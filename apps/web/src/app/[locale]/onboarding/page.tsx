'use client';

import { Link, useRouter } from '@/i18n/navigation';
import { formatDynamicPriority } from '@/i18n/dynamic-labels';
import React, { useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { EditorialNav } from '@/components/layout/editorial-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EDUCATION_OPTIONS } from '@/lib/data/careers-data';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  R2ExtractedSkill,
  R2ResumeParseMeta,
  R2_CANONICAL_SKILLS,
  R2_REVIEW_CATEGORIES,
  buildDetailedSkillGapAnalysisTS,
  buildFiveLevelLearningPathTS,
  getSafeEducationLabel,
  getSafeExperienceTitle,
  getSafeProjectTitle,
  getSafeTechnologiesList,
  mapSkillToReviewCategory,
  normalizeSkillTokenTS,
  recommendCareerRolesTS,
} from '@/lib/r2/r2-engine';
import {
  R2OnboardingStage,
  readR2CompletedLearningIds,
  readR2ConfirmedSkills,
  readR2WorkflowProgress,
  readSessionResumeSummary,
  saveR2ConfirmedSkills,
  saveR2WorkflowProgress,
  saveSessionResumeSummary,
} from '@/lib/r2/workflow-state';

const STAGES: Array<{ id: R2OnboardingStage; num: number; label: string; shortDesc: string }> = [
  { id: 'account', num: 1, label: 'Account', shortDesc: 'Session & Profile' },
  { id: 'resume', num: 2, label: 'Resume', shortDesc: 'PDF / DOCX Upload' },
  { id: 'skills', num: 3, label: 'Skills', shortDesc: 'Review & Confirm' },
  { id: 'career', num: 4, label: 'Career', shortDesc: 'Role Match & Select' },
  { id: 'learning', num: 5, label: 'Learning', shortDesc: 'Gaps & 5-Level Path' },
];

const FULL_NAME_REGEX = /^[a-zA-Z\s.'-]{2,50}$/;

export default function OnboardingPage() {
  const router = useRouter();
  const { state, isHydrated, updateState, setTargetRole } = useCandidateState();
  const tOnb = useTranslations('Onboarding');
  const tCommon = useTranslations('Common');
  const tDyn = useTranslations('Dynamic');
  const locale = useLocale();

  const localizedStages = [
    { id: 'account' as R2OnboardingStage, num: 1, label: tOnb('stage1Label'), shortDesc: tOnb('stage1Desc') },
    { id: 'resume' as R2OnboardingStage, num: 2, label: tOnb('stage2Label'), shortDesc: tOnb('stage2Desc') },
    { id: 'skills' as R2OnboardingStage, num: 3, label: tOnb('stage3Label'), shortDesc: tOnb('stage3Desc') },
    { id: 'career' as R2OnboardingStage, num: 4, label: tOnb('stage4Label'), shortDesc: tOnb('stage4Desc') },
    { id: 'learning' as R2OnboardingStage, num: 5, label: tOnb('stage5Label'), shortDesc: tOnb('stage5Desc') },
  ];

  const [authChecked, setAuthChecked] = useState(false);
  const [stage, setStage] = useState<R2OnboardingStage>('account');
  const [candidateName, setCandidateName] = useState('');
  const [education, setEducation] = useState<string>(EDUCATION_OPTIONS[0]);
  const [experienceLevel, setExperienceLevel] = useState('Student / Entry-Level');

  // Stage 2: Resume Upload & Extraction
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressPct, setUploadProgressPct] = useState(0);
  const [resumeMeta, setResumeMeta] = useState<R2ResumeParseMeta | null>(null);
  const [pasteFallbackOpen, setPasteFallbackOpen] = useState(false);
  const [pastedResumeText, setPastedResumeText] = useState('');
  const [uploadBanner, setUploadBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Stage 3: Skills Review
  const [skills, setSkills] = useState<R2ExtractedSkill[]>([]);
  const [newSkillText, setNewSkillText] = useState('');
  const [isSavingSkills, setIsSavingSkills] = useState(false);

  // Stage 4: Career Recommendations & Selection
  const [selectedRoleSlug, setSelectedRoleSlug] = useState('');

  // Stage 5: Learning Path completion IDs & finishing
  const [completedLearningIds, setCompletedLearningIds] = useState<string[]>([]);
  const [isCompleting, setIsCompleting] = useState(false);

  const userId = state.user.email || state.user.id || 'demo-learner';

  // Verify auth session + restore persisted onboarding progress
  useEffect(() => {
    let active = true;
    async function verifyAuthAndHydrate() {
      if (isSupabaseConfigured()) {
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!active) return;
          if (!user) {
            router.replace(`${ROUTES.auth.login}?next=${encodeURIComponent(ROUTES.onboarding)}`);
            return;
          }
          if (user.user_metadata?.full_name && !candidateName) {
            setCandidateName(String(user.user_metadata.full_name));
          }
        } catch {
          if (active) {
            router.replace(`${ROUTES.auth.login}?next=${encodeURIComponent(ROUTES.onboarding)}`);
          }
          return;
        }
      }

      if (!active) return;
      setAuthChecked(true);

      const savedProgress = readR2WorkflowProgress();
      const restoredStage: R2OnboardingStage =
        savedProgress.currentStage === 'completed' ? 'learning' : savedProgress.currentStage || 'account';
      setStage(restoredStage);
      if (savedProgress.targetRoleSlug) {
        setSelectedRoleSlug(savedProgress.targetRoleSlug);
      }

      const sessionMeta = readSessionResumeSummary();
      if (sessionMeta) setResumeMeta(sessionMeta);

      const localSkills = readR2ConfirmedSkills();
      if (localSkills.length > 0) setSkills(localSkills);

      try {
        const rawExt = window.localStorage.getItem('l2h_profile_extended_v1');
        if (rawExt) {
          const ext = JSON.parse(rawExt);
          if (ext.experienceLevel) setExperienceLevel(ext.experienceLevel);
          if (Array.isArray(ext.education) && ext.education[0]?.degree) {
            setEducation(ext.education[0].degree);
          }
        }
      } catch {}

      setCompletedLearningIds(readR2CompletedLearningIds());
    }

    verifyAuthAndHydrate();
    return () => {
      active = false;
    };
  }, [router]);

  // Sync candidate name & backend skills once state hydrates
  useEffect(() => {
    if (!isHydrated) return;
    if (state.user.name && state.user.name !== 'Candidate' && !candidateName) {
      setCandidateName(state.user.name);
    }
    if (!selectedRoleSlug && state.targetCareerSlug) {
      setSelectedRoleSlug(state.targetCareerSlug);
    }

    fetch(`/api/r2/learner/skills?user_id=${encodeURIComponent(userId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.skills) && data.skills.length > 0) {
          setSkills((prev) => (prev.length > 0 ? prev : data.skills));
        }
      })
      .catch(() => {});
  }, [isHydrated, state.user.name, state.targetCareerSlug, userId]);

  const confirmedSkillList = useMemo(
    () => skills.filter((s) => s.is_confirmed).map((s) => s.skill_id),
    [skills]
  );

  const groupedReviewSkills = useMemo(() => {
    const groups: Record<string, R2ExtractedSkill[]> = {};
    R2_REVIEW_CATEGORIES.forEach((c) => {
      groups[c] = [];
    });
    skills.forEach((sk) => {
      const cat = mapSkillToReviewCategory(sk.category, sk.skill_id);
      groups[cat].push(sk);
    });
    return groups;
  }, [skills]);

  const careerAnalysis = useMemo(
    () => recommendCareerRolesTS(confirmedSkillList),
    [confirmedSkillList]
  );

  const activeGapAnalysis = useMemo(() => {
    const slug =
      selectedRoleSlug || careerAnalysis.recommendations[0]?.role.role_slug || 'full-stack-developer';
    return buildDetailedSkillGapAnalysisTS(confirmedSkillList, slug);
  }, [confirmedSkillList, selectedRoleSlug, careerAnalysis.recommendations]);

  const fiveLevelPlan = useMemo(
    () => buildFiveLevelLearningPathTS(activeGapAnalysis, completedLearningIds),
    [activeGapAnalysis, completedLearningIds]
  );

  const handleStageJump = (target: R2OnboardingStage) => {
    setStage(target);
    saveR2WorkflowProgress({ currentStage: target });
  };

  // STAGE 1: Save Account Step
  const handleContinueAccount = () => {
    const cleanName = candidateName.trim();
    if (!FULL_NAME_REGEX.test(cleanName)) {
      setUploadBanner({ type: 'error', message: 'Please enter your full name (2–50 letters) before continuing.' });
      return;
    }
    setUploadBanner(null);
    updateState((prev) => ({
      ...prev,
      user: { ...prev.user, name: cleanName },
    }));

    // Persist education & experience level so reload and My Profile stay synced
    try {
      const existing = JSON.parse(window.localStorage.getItem('l2h_profile_extended_v1') || '{}');
      const existingEdu = Array.isArray(existing.education) ? existing.education : [];
      const nextEdu =
        existingEdu.length > 0
          ? existingEdu
          : [
              {
                id: 'edu-onboarding',
                institution: 'Declared during Onboarding',
                degree: education,
                department: '',
                graduation_year: new Date().getFullYear(),
                cgpa: '',
              },
            ];
      window.localStorage.setItem(
        'l2h_profile_extended_v1',
        JSON.stringify({
          ...existing,
          experienceLevel,
          education: nextEdu,
        })
      );
      void fetch('/api/profile/unified', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          section: 'preferences',
          experience_level: experienceLevel,
        }),
      });
      void fetch('/api/profile/unified', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          section: 'details',
          full_name: cleanName,
          education: nextEdu.map((e: any) => ({
            id: e.id,
            institution: e.institution,
            degree: e.degree,
            department: e.department || '',
            graduation_year: e.graduation_year || null,
            cgpa: e.cgpa || null,
          })),
        }),
      });
    } catch {}

    saveR2WorkflowProgress({
      currentStage: 'resume',
      completedStages: ['account'],
    });
    setStage('resume');
  };

  // STAGE 2: Resume Upload / Parse
  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadBanner(null);
    if (file.size > 5 * 1024 * 1024) {
      setUploadBanner({ type: 'error', message: 'File exceeds the 5 MB size limit. Please upload a smaller PDF or DOCX.' });
      return;
    }
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx') && !lower.endsWith('.txt')) {
      setUploadBanner({ type: 'error', message: 'Unsupported format. Only PDF, DOCX, or TXT files are accepted.' });
      return;
    }

    setIsUploading(true);
    setUploadProgressPct(25);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('user_id', userId);

      setUploadProgressPct(60);
      const res = await fetch('/api/r2/resume/parse', {
        method: 'POST',
        headers: getLocaleHeaders(locale),
        body: formData,
      });
      const data = await res.json();
      setUploadProgressPct(90);

      if (!res.ok || !data?.ok) {
        setUploadBanner({
          type: 'error',
          message:
            data?.error ||
            `Resume extraction returned ${data?.status || 'ERROR'}. Upload a selectable-text PDF/DOCX or paste resume text to retry.`,
        });
        return;
      }

      const extractedSkills: R2ExtractedSkill[] = Array.isArray(data.extracted_skills)
        ? data.extracted_skills
        : [];
      const meta: R2ResumeParseMeta = {
        ok: true,
        status: data.status || 'PARSED',
        file_name: data.file_name || file.name,
        file_type: data.file_type || (lower.endsWith('.pdf') ? 'PDF' : lower.endsWith('.docx') ? 'DOCX' : 'TXT'),
        file_size_bytes: data.file_size_bytes || file.size,
        extractor: data.extractor,
        is_duplicate: Boolean(data.is_duplicate),
        needs_ocr: Boolean(data.needs_ocr),
        checksum: data.checksum,
        contact: data.contact,
        education: Array.isArray(data.education) ? data.education : [],
        experience: Array.isArray(data.experience) ? data.experience : [],
        projects: Array.isArray(data.projects) ? data.projects : [],
        certifications: Array.isArray(data.certifications) ? data.certifications : [],
        total_years_experience: data.total_years_experience,
      };

      if (meta.contact?.name && (!candidateName || candidateName === 'Candidate')) {
        setCandidateName(meta.contact.name);
      }

      setResumeMeta(meta);
      saveSessionResumeSummary(meta);
      setSkills(extractedSkills);
      saveR2ConfirmedSkills(extractedSkills);
      saveR2WorkflowProgress({
        resumeUploaded: true,
        resumeFileName: meta.file_name,
        resumeFileType: meta.file_type,
        resumeStatus: meta.status,
        extractedCount: extractedSkills.length,
        completedStages: ['account', 'resume'],
      });
      setUploadProgressPct(100);
      setUploadBanner({
        type: 'success',
        message: `Extracted ${extractedSkills.length} technical skills and structured profile sections from ${meta.file_name}.`,
      });
    } catch {
      setUploadBanner({
        type: 'error',
        message: 'Could not reach resume parser. Verify your file and click retry, or paste your resume text.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handlePasteTextParse = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pastedResumeText.trim();
    if (clean.length < 40) {
      setUploadBanner({ type: 'error', message: 'Please paste at least 40 characters of resume text.' });
      return;
    }
    setIsUploading(true);
    setUploadBanner(null);
    try {
      const fd = new FormData();
      fd.append('user_id', userId);
      fd.append('raw_text', clean);
      const res = await fetch('/api/r2/resume/parse', {
        method: 'POST',
        headers: getLocaleHeaders(locale),
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setUploadBanner({ type: 'error', message: data?.error || 'Could not parse pasted text.' });
        return;
      }
      const extractedSkills: R2ExtractedSkill[] = Array.isArray(data.extracted_skills) ? data.extracted_skills : [];
      const meta: R2ResumeParseMeta = {
        ok: true,
        status: 'PARSED',
        file_name: 'pasted_resume.txt',
        file_type: 'TXT',
        extractor: data.extractor,
        contact: data.contact,
        education: Array.isArray(data.education) ? data.education : [],
        experience: Array.isArray(data.experience) ? data.experience : [],
        projects: Array.isArray(data.projects) ? data.projects : [],
        certifications: Array.isArray(data.certifications) ? data.certifications : [],
        total_years_experience: data.total_years_experience,
      };
      setResumeMeta(meta);
      saveSessionResumeSummary(meta);
      setSkills(extractedSkills);
      saveR2ConfirmedSkills(extractedSkills);
      saveR2WorkflowProgress({
        resumeUploaded: true,
        resumeFileName: 'pasted_resume.txt',
        resumeFileType: 'TXT',
        resumeStatus: 'PARSED',
        extractedCount: extractedSkills.length,
        completedStages: ['account', 'resume'],
      });
      setPasteFallbackOpen(false);
      setPastedResumeText('');
      setUploadBanner({
        type: 'success',
        message: `Extracted ${extractedSkills.length} normalized skills from your pasted resume text.`,
      });
    } catch {
      setUploadBanner({ type: 'error', message: 'Resume text parsing failed. Please retry.' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveResume = () => {
    setResumeMeta(null);
    saveSessionResumeSummary(null);
    setUploadBanner(null);
    saveR2WorkflowProgress({ resumeUploaded: false, resumeFileName: undefined, resumeStatus: undefined });
  };

  // STAGE 3: Skill Review Actions
  const toggleSkillConfirmed = (skillId: string) => {
    const next = skills.map((s) =>
      s.skill_id === skillId ? { ...s, is_confirmed: !s.is_confirmed } : s
    );
    setSkills(next);
    saveR2ConfirmedSkills(next);
  };

  const removeSkill = (skillId: string) => {
    const next = skills.filter((s) => s.skill_id !== skillId);
    setSkills(next);
    saveR2ConfirmedSkills(next);
  };

  const addSkillManually = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newSkillText.trim();
    if (!raw) return;
    const norm = normalizeSkillTokenTS(raw);
    if (!norm) {
      setUploadBanner({
        type: 'error',
        message: `"${raw}" was not recognized in the canonical skill catalog. Try Python, SQL, Machine Learning, React, Docker, AWS, FastAPI, etc.`,
      });
      return;
    }
    if (skills.some((s) => s.skill_id === norm.skill_id)) {
      setUploadBanner({ type: 'error', message: `${norm.canonical_name} is already listed in your review.` });
      return;
    }
    const added: R2ExtractedSkill = {
      skill_id: norm.skill_id,
      canonical_name: norm.canonical_name,
      original_text: raw,
      category: norm.category,
      source_type: 'MANUAL',
      extraction_method: 'manual_onboarding_entry',
      confidence: 1.0,
      supporting_text: '',
      evidence_location: 'onboarding_skill_review',
      is_confirmed: true,
    };
    const next = [...skills, added];
    setSkills(next);
    saveR2ConfirmedSkills(next);
    setNewSkillText('');
    setUploadBanner(null);
  };

  const handleContinueSkillsToCareer = async () => {
    setIsSavingSkills(true);
    setUploadBanner(null);
    saveR2ConfirmedSkills(skills);
    try {
      await fetch('/api/r2/learner/skills', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({ user_id: userId, mode: 'replace', skills }),
      }).catch(() => {});
    } finally {
      setIsSavingSkills(false);
    }
    saveR2WorkflowProgress({
      currentStage: 'career',
      completedStages: ['account', 'resume', 'skills'],
      confirmedSkillCount: skills.filter((s) => s.is_confirmed).length,
    });
    setStage('career');
  };

  // STAGE 4: Select Career Role -> Learning Path
  const handleSelectRoleForLearning = async (slug: string) => {
    setSelectedRoleSlug(slug);
    await setTargetRole(slug);
    saveR2WorkflowProgress({
      currentStage: 'learning',
      targetRoleSlug: slug,
      completedStages: ['account', 'resume', 'skills', 'career'],
    });
    setStage('learning');
  };

  // STAGE 5: Toggle Manual Step Completion & Finish Onboarding
  const handleToggleLearningStep = (stepId: string) => {
    const exists = completedLearningIds.includes(stepId);
    const nextIds = exists
      ? completedLearningIds.filter((id) => id !== stepId)
      : [...completedLearningIds, stepId];
    setCompletedLearningIds(nextIds);

    try {
      const existing = JSON.parse(localStorage.getItem('l2h_r2_learning_steps_v1') || '[]');
      const mapById = new Map<string, any>(
        (Array.isArray(existing) ? existing : []).map((x: any) => [x.step_id, x])
      );
      fiveLevelPlan.forEach((step) => {
        mapById.set(step.step_id, {
          step_id: step.step_id,
          skill_id: step.skill_id,
          skill_name: step.topic,
          priority: step.priority,
          title: step.topic,
          action: step.practicalTask,
          resource_title: step.resourceTitle,
          resource_provider: step.resourceProvider,
          resource_url: step.resourceUrl,
          resource_status: step.resourceStatus,
          estimated_hours: step.estimatedHours,
          level: step.level,
          levelTitle: step.levelTitle,
          prerequisites: step.prerequisites,
          completed: nextIds.includes(step.step_id),
        });
      });
      localStorage.setItem('l2h_r2_learning_steps_v1', JSON.stringify(Array.from(mapById.values())));
    } catch {}
  };

  const handleFinishOnboarding = async (destination: string) => {
    setIsCompleting(true);
    try {
      const finalRoleSlug =
        selectedRoleSlug || activeGapAnalysis.role.role_slug || 'full-stack-developer';
      await setTargetRole(finalRoleSlug);

      // Persist serialized 5-level learning steps without inventing completion
      try {
        localStorage.setItem(
          'l2h_r2_learning_steps_v1',
          JSON.stringify(
            fiveLevelPlan.map((step) => ({
              step_id: step.step_id,
              skill_id: step.skill_id,
              skill_name: step.topic,
              priority: step.priority,
              title: step.topic,
              action: step.practicalTask,
              resource_title: step.resourceTitle,
              resource_provider: step.resourceProvider,
              resource_url: step.resourceUrl,
              resource_status: step.resourceStatus,
              estimated_hours: step.estimatedHours,
              level: step.level,
              levelTitle: step.levelTitle,
              prerequisites: step.prerequisites,
              completed: step.completed,
            }))
          )
        );
      } catch {}

      saveR2WorkflowProgress({
        currentStage: 'completed',
        targetRoleSlug: finalRoleSlug,
        completedStages: ['account', 'resume', 'skills', 'career', 'learning'],
      });

      if (isSupabaseConfigured()) {
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user) {
            await supabase
              .from('profiles')
              .update({
                full_name: candidateName.trim() || user.user_metadata?.full_name || 'Candidate',
                target_career_slug: finalRoleSlug,
                headline: `${activeGapAnalysis.role.role_title} Track`,
                onboarding_completed: true,
                updated_at: new Date().toISOString(),
              })
              .eq('id', user.id);
          }
        } catch {}
      }

      router.push(destination);
    } finally {
      setIsCompleting(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#1E293B] border-t-[#4F46E5] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold uppercase text-[#475569]">{tOnb('verifyingSession')}</p>
        </div>
      </div>
    );
  }

  const currentStageNum = localizedStages.find((s) => s.id === stage)?.num || 1;

  return (
    <div className="min-h-screen flex flex-col bg-brand-cream">
      <EditorialNav />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Progress Stepper Header */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <Badge variant="yellow" className="mb-1.5">
                {tOnb('stageBanner', { step: currentStageNum })}
              </Badge>
              <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[#1E293B]">
                {tOnb('title')}
              </h1>
            </div>
            <Link href={ROUTES.app.dashboard} className="text-xs font-bold text-[#4F46E5] hover:underline">
              {tOnb('openProfileLink')}
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {localizedStages.map((st) => {
              const isCurrent = st.id === stage;
              const isDone = currentStageNum > st.num;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleStageJump(st.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    isCurrent
                      ? 'bg-[#EEF2FF] border-[#4F46E5] shadow-sm'
                      : isDone
                      ? 'bg-emerald-50/70 border-emerald-200 hover:border-[#4F46E5]'
                      : 'bg-[#F8FAFC] border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase text-[#475569]">
                      {tOnb('stepLabel', { step: st.num })}
                    </span>
                    {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />}
                  </div>
                  <div className="text-xs font-bold text-[#1E293B] mt-0.5">{st.label}</div>
                  <div className="text-[10px] text-[#475569]">{st.shortDesc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Status / Validation Notice */}
        {uploadBanner && (
          <div
            className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
              uploadBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
                : 'bg-red-50 border-red-200 text-[#DC2626]'
            }`}
          >
            <span>{uploadBanner.message}</span>
            <button type="button" onClick={() => setUploadBanner(null)} className="underline uppercase">
              {tOnb('dismiss')}
            </button>
          </div>
        )}

        {/* STAGE 1: ACCOUNT */}
        {stage === 'account' && (
          <Card className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                  {tOnb('step1Heading')}
                </h2>
                <p className="text-xs text-[#475569]">
                  {tOnb('step1Subtitle', { email: state.user.email || tCommon('candidate') })}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase text-[#475569] block mb-1.5">
                  {tOnb('nameLabel')}
                </label>
                <input
                  type="text"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  placeholder={tOnb('namePlaceholder')}
                  className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-[#475569] block mb-1.5">
                  {tOnb('educationLabel')}
                </label>
                <select
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                >
                  {EDUCATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-[#475569] block mb-1.5">
                  {tOnb('levelLabel')}
                </label>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                >
                  <option value="Student / Entry-Level">{tOnb('levelEntry')}</option>
                  <option value="Early Career">{tOnb('levelEarly')}</option>
                  <option value="Experienced / Career Switcher">{tOnb('levelExp')}</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200">
              <Button type="button" variant="accent" className="rounded-xl bg-[#4F46E5] text-white" onClick={handleContinueAccount}>
                {tOnb('continueToResume')} <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          </Card>
        )}

        {/* STAGE 2: RESUME UPLOAD & EXTRACTION */}
        {stage === 'resume' && (
          <Card className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                    {tOnb('step2Heading')}
                  </h2>
                  <p className="text-xs text-[#475569]">
                    {tOnb('step2Subtitle')}
                  </p>
                </div>
              </div>

              {resumeMeta?.ok && (
                <button
                  type="button"
                  onClick={handleRemoveResume}
                  className="text-xs font-bold text-[#DC2626] hover:underline flex items-center gap-1 self-start sm:self-center"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {tOnb('removeReplace')}
                </button>
              )}
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-4 bg-[#F8FAFC]">
              <div className="flex flex-wrap justify-center gap-3">
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={handleResumeUpload}
                    disabled={isUploading}
                    className="hidden"
                  />
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold transition-colors">
                    <Upload className="w-4 h-4" />
                    {isUploading ? tOnb('analyzingResume') : resumeMeta?.ok ? tOnb('replaceResumeBtn') : tOnb('uploadResumeBtn')}
                  </span>
                </label>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPasteFallbackOpen(!pasteFallbackOpen)}
                  className="rounded-xl text-xs font-bold"
                >
                  {pasteFallbackOpen ? tOnb('hideTextInput') : tOnb('pasteTextBtn')}
                </Button>
              </div>

              {isUploading && (
                <div className="max-w-md mx-auto space-y-1">
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-[#4F46E5] transition-all duration-300"
                      style={{ width: `${uploadProgressPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-semibold text-[#475569]">
                    {tOnb('extractingPct', { pct: uploadProgressPct })}
                  </p>
                </div>
              )}

              {pasteFallbackOpen && (
                <form onSubmit={handlePasteTextParse} className="max-w-2xl mx-auto text-left space-y-3 pt-2">
                  <textarea
                    value={pastedResumeText}
                    onChange={(e) => setPastedResumeText(e.target.value)}
                    rows={6}
                    placeholder={tOnb('pastePlaceholder')}
                    className="w-full p-3 rounded-xl border border-slate-300 bg-white text-xs font-mono text-[#1E293B]"
                  />
                  <Button type="submit" variant="primary" size="sm" disabled={isUploading} className="rounded-xl">
                    {tOnb('submitTextBtn')}
                  </Button>
                </form>
              )}
            </div>

            {/* Safe Extraction Preview (Zero raw object child crashes) */}
            {resumeMeta?.ok && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-1">
                  <div className="text-[10px] font-bold uppercase text-[#475569]">{tOnb('docAndName')}</div>
                  <div className="font-bold text-[#1E293B]">{resumeMeta.file_name} ({resumeMeta.file_type})</div>
                  {resumeMeta.contact?.name && (
                    <div className="text-[#475569]">{tOnb('detectedName')} <strong>{resumeMeta.contact.name}</strong></div>
                  )}
                  <div className="text-[#16A34A] font-bold">{tOnb('skillsExtracted', { count: skills.length })}</div>
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-1">
                  <div className="text-[10px] font-bold uppercase text-[#475569]">
                    {tOnb('educationCount', { count: resumeMeta.education?.length || 0 })}
                  </div>
                  {resumeMeta.education && resumeMeta.education.length > 0 ? (
                    resumeMeta.education.map((edu, i) => (
                      <div key={`onb-edu-${i}`} className="text-[#1E293B] font-medium">
                        &bull; {getSafeEducationLabel(edu)}
                      </div>
                    ))
                  ) : (
                    <div className="text-[#475569]">{tOnb('noDegreeDetected')}</div>
                  )}
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-1">
                  <div className="text-[10px] font-bold uppercase text-[#475569]">
                    {tOnb('certsCount', { count: resumeMeta.certifications?.length || 0 })}
                  </div>
                  {resumeMeta.certifications && resumeMeta.certifications.length > 0 ? (
                    resumeMeta.certifications.map((cert, i) => (
                      <div key={`onb-cert-${i}`} className="text-[#1E293B]">&bull; {String(cert)}</div>
                    ))
                  ) : (
                    <div className="text-[#475569]">{tOnb('noCertsFound')}</div>
                  )}
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-2 md:col-span-3 lg:col-span-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-[#475569]">
                        {tOnb('experienceCount', { count: resumeMeta.experience?.length || 0 })}
                      </div>
                      {resumeMeta.experience && resumeMeta.experience.length > 0 ? (
                        resumeMeta.experience.map((exp, idx) => {
                          const title = getSafeExperienceTitle(exp);
                          const techs = typeof exp === 'object' && exp ? getSafeTechnologiesList(exp.technologies || exp.technologiesUsed) : [];
                          return (
                            <div key={`onb-exp-${idx}`} className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                              <div className="font-bold text-[#1E293B]">{title}</div>
                              {techs.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {techs.map((t, ti) => (
                                    <span key={`onb-exp-tech-${idx}-${ti}`} className="px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-semibold">
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-[#475569]">{tOnb('noExpParsed')}</div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-[#475569]">
                        {tOnb('projectsCount', { count: resumeMeta.projects?.length || 0 })}
                      </div>
                      {resumeMeta.projects && resumeMeta.projects.length > 0 ? (
                        resumeMeta.projects.map((proj, idx) => {
                          const info = getSafeProjectTitle(proj);
                          const techs = typeof proj === 'object' && proj ? getSafeTechnologiesList(proj.technologies) : [];
                          return (
                            <div key={`onb-proj-${idx}`} className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                              <div className="font-bold text-[#1E293B]">{info.title}</div>
                              {info.description && <div className="text-[#475569] line-clamp-2">{info.description}</div>}
                              {techs.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {techs.map((t, ti) => (
                                    <span key={`onb-proj-tech-${idx}-${ti}`} className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#1E293B] text-[10px] font-semibold">
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-[#475569]">{tOnb('noProjectsParsed')}</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={() => handleStageJump('account')} className="rounded-xl">
                <ArrowLeft className="w-4 h-4 mr-1.5" /> {tCommon('back')}
              </Button>
              <Button
                type="button"
                variant="accent"
                className="rounded-xl bg-[#4F46E5] text-white"
                onClick={() => handleStageJump('skills')}
              >
                {tOnb('reviewExtractedSkills', { count: skills.length })} <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          </Card>
        )}

        {/* STAGE 3: CATEGORIZED EXTRACTED SKILL REVIEW */}
        {stage === 'skills' && (
          <Card className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                  {tOnb('step3Heading', { count: skills.filter((s) => s.is_confirmed).length })}
                </h2>
                <p className="text-xs text-[#475569]">
                  {tOnb('step3Subtitle')}
                </p>
              </div>
            </div>

            <form onSubmit={addSkillManually} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                list="onboarding-canonical-skills"
                value={newSkillText}
                onChange={(e) => setNewSkillText(e.target.value)}
                placeholder={tOnb('addSkillPlaceholder')}
                className="flex-1 h-10 px-4 rounded-xl border border-slate-300 text-xs text-[#1E293B]"
              />
              <datalist id="onboarding-canonical-skills">
                {R2_CANONICAL_SKILLS.map((s) => (
                  <option key={s.skill_id} value={s.canonical_name} />
                ))}
              </datalist>
              <Button type="submit" variant="outline" size="sm" className="rounded-xl h-10">
                <Plus className="w-3.5 h-3.5 mr-1" /> {tOnb('addSkillBtn')}
              </Button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {R2_REVIEW_CATEGORIES.map((categoryName) => {
                const catSkills = groupedReviewSkills[categoryName] || [];
                return (
                  <div key={categoryName} className="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#1E293B]">
                        {categoryName}
                      </span>
                      <span className="text-[11px] font-bold text-[#475569]">{catSkills.length}</span>
                    </div>
                    {catSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {catSkills.map((sk) => (
                          <div
                            key={sk.skill_id}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-bold ${
                              sk.is_confirmed
                                ? 'bg-white border-[#4F46E5] text-[#1E293B]'
                                : 'bg-slate-100 border-slate-300 text-[#475569]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleSkillConfirmed(sk.skill_id)}
                              className="flex items-center gap-1"
                              title={sk.is_confirmed ? tOnb('unconfirmSkillTitle') : tOnb('confirmSkillTitle')}
                            >
                              {sk.is_confirmed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                              ) : (
                                <span className="w-3.5 h-3.5 rounded-full border border-slate-400 inline-block" />
                              )}
                              <span>{sk.canonical_name}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSkill(sk.skill_id)}
                              className="text-[#DC2626] hover:opacity-75"
                              aria-label={`Remove ${sk.canonical_name}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#475569]">{tOnb('noSkillsInCategory')}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={() => handleStageJump('resume')} className="rounded-xl">
                <ArrowLeft className="w-4 h-4 mr-1.5" /> {tOnb('backToResume')}
              </Button>
              <Button
                type="button"
                variant="accent"
                disabled={isSavingSkills}
                onClick={handleContinueSkillsToCareer}
                className="rounded-xl bg-[#4F46E5] text-white"
              >
                {isSavingSkills ? tOnb('savingProfile') : tOnb('continueToCareer')} <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          </Card>
        )}

        {/* STAGE 4: CAREER PROFILE ANALYSIS & ROLE RECOMMENDATIONS */}
        {stage === 'career' && (
          <div className="space-y-6">
            {/* Step 6: Career Profile Summary */}
            <Card className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#4F46E5]" />
                <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                  {tOnb('step4Heading')}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                  <div className="font-bold uppercase text-[10px] text-[#475569]">{tOnb('confirmedStrengths')}</div>
                  <div className="font-bold text-[#1E293B] mt-1">
                    {tOnb('confirmedSkillsCount', { count: confirmedSkillList.length })}
                  </div>
                  <div className="text-[#475569] mt-1">
                    {tOnb('activeCategoriesPrefix')}{' '}
                    {R2_REVIEW_CATEGORIES.filter((cat) => (groupedReviewSkills[cat] || []).some((s) => s.is_confirmed)).join(', ') || tOnb('noneConfirmedYet')}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                  <div className="font-bold uppercase text-[10px] text-[#475569]">{tOnb('resumeEvidence')}</div>
                  <div className="font-bold text-[#1E293B] mt-1">
                    {tOnb('evidenceSummary', { projects: resumeMeta?.projects?.length || 0, exp: resumeMeta?.experience?.length || 0 })}
                  </div>
                  <div className="text-[#475569] mt-1">{tOnb('educationPrefix')} {education}</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                  <div className="font-bold uppercase text-[10px] text-[#475569]">{tOnb('targetRecs')}</div>
                  <div className="font-bold text-[#1E293B] mt-1">
                    {tOnb('tenTracks')}
                  </div>
                  <div className="text-[#475569] mt-1">
                    {tOnb('rankedStrictly')}
                  </div>
                </div>
              </div>

              {careerAnalysis.insufficientData && (
                <div className="p-4 rounded-2xl bg-[#FEF3C7] border border-amber-300 text-xs font-semibold text-[#92400E] flex items-center justify-between gap-3">
                  <span>
                    {tOnb('insufficientDataBanner', { count: confirmedSkillList.length })}
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={() => handleStageJump('skills')}>
                    {tOnb('editSkillsLink')}
                  </Button>
                </div>
              )}
            </Card>

            {/* Step 7 & 8: Ranked 10 Supported Roles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {careerAnalysis.recommendations.map((rec, idx) => {
                const isSelected = selectedRoleSlug === rec.role.role_slug;
                return (
                  <Card
                    key={rec.role.role_slug}
                    className={`p-5 bg-white rounded-3xl border space-y-3 flex flex-col justify-between ${
                      isSelected ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={idx < 3 ? 'yellow' : 'default'}>
                          {tOnb('recommendedBadge', { rank: idx + 1, matched: rec.matchedRequired.length, total: rec.role.required_skills.length })}
                        </Badge>
                        {isSelected && (
                          <span className="text-xs font-bold text-[#16A34A] flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> {tOnb('selected')}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-bold uppercase text-[#1E293B]">
                        {rec.role.role_title}
                      </h3>
                      <p className="text-xs text-[#475569]">{rec.role.description}</p>
                      <p className="text-xs font-semibold text-[#1E293B] bg-[#F8FAFC] p-2.5 rounded-xl border border-slate-200">
                        {rec.suitabilityReason}
                      </p>

                      <div className="text-[11px] space-y-1">
                        <div>
                          <strong className="text-[#16A34A]">{tOnb('existingMatching')}</strong>{' '}
                          {[...rec.matchedRequired, ...rec.matchedPreferred].join(', ') || tOnb('noneYet')}
                        </div>
                        <div>
                          <strong className="text-[#DC2626]">{tOnb('missingRequired')}</strong>{' '}
                          {rec.missingRequired.join(', ') || tOnb('allCoreMatched')}
                        </div>
                        <div>
                          <strong className="text-[#4F46E5]">{tOnb('devOpportunities')}</strong>{' '}
                          {rec.missingPreferred.join(', ') || tOnb('preferredCovered')}
                        </div>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant={isSelected ? 'primary' : 'accent'}
                      className="rounded-xl w-full bg-[#4F46E5] text-white text-xs font-bold"
                      onClick={() => handleSelectRoleForLearning(rec.role.role_slug)}
                    >
                      {tOnb('selectRoleAndGaps', { role: rec.role.role_title })}
                    </Button>
                  </Card>
                );
              })}
            </div>

            <div className="flex justify-start">
              <Button type="button" variant="outline" onClick={() => handleStageJump('skills')} className="rounded-xl">
                <ArrowLeft className="w-4 h-4 mr-1.5" /> {tOnb('backToSkillReview')}
              </Button>
            </div>
          </div>
        )}

        {/* STAGE 5: MISSING SKILLS COMPARISON (A / B / C) & 5-LEVEL LEARNING PATH */}
        {stage === 'learning' && (
          <div className="space-y-6">
            <Card className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <Badge variant="yellow">{tOnb('targetRoleSelected')}</Badge>
                  <h2 className="font-display text-2xl font-bold uppercase text-[#1E293B] mt-1">
                    {tOnb('step5Heading', { role: activeGapAnalysis.role.role_title })}
                  </h2>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => handleStageJump('career')} className="rounded-xl">
                  {tOnb('switchTargetRole')}
                </Button>
              </div>

              {/* A, B, C Comparison Categories */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                {/* A. Skills Already Possessed */}
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                  <div className="font-extrabold uppercase text-[#16A34A]">
                    {tOnb('possessedHeading', { count: activeGapAnalysis.possessedSkills.length })}
                  </div>
                  {activeGapAnalysis.possessedSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {activeGapAnalysis.possessedSkills.map((s) => (
                        <span key={s.skill_id} className="px-2 py-0.5 rounded-lg bg-white border border-emerald-200 font-bold text-[#1E293B]">
                          &#10003; {s.skill_name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#475569]">{tOnb('noConfirmedMatched')}</p>
                  )}
                </div>

                {/* B. Missing Required Skills */}
                <div className="p-4 rounded-2xl bg-red-50/60 border border-red-200 space-y-2">
                  <div className="font-extrabold uppercase text-[#DC2626]">
                    {tOnb('missingRequiredHeading', { count: activeGapAnalysis.missingRequired.length })}
                  </div>
                  {activeGapAnalysis.missingRequired.length > 0 ? (
                    <ul className="space-y-2">
                      {activeGapAnalysis.missingRequired.map((gap) => (
                        <li key={gap.skill_id} className="p-2.5 rounded-xl bg-white border border-red-100 space-y-1">
                          <div className="font-bold text-[#1E293B]">
                            {gap.skill_name} <span className="text-[10px] text-[#DC2626]">({formatDynamicPriority(gap.priority, tDyn)})</span>
                          </div>
                          <p className="text-[11px] text-[#475569]"><strong>{tOnb('meansLabel')}</strong> {gap.whatItMeans}</p>
                          <p className="text-[11px] text-[#475569]"><strong>{tOnb('neededForRoleLabel')}</strong> {gap.whyNeededForRole}</p>
                          <p className="text-[11px] text-[#475569]">
                            <strong>{tOnb('prerequisitesLabel')}</strong> {gap.prerequisites.length > 0 ? gap.prerequisites.join(', ') : tOnb('foundationalPrereq')}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[#16A34A] font-bold">{tOnb('allRequiredConfirmed', { role: activeGapAnalysis.role.role_title })}</p>
                  )}
                </div>

                {/* C. Preferred Skills */}
                <div className="p-4 rounded-2xl bg-[#EEF2FF]/70 border border-[#4F46E5]/20 space-y-2">
                  <div className="font-extrabold uppercase text-[#4F46E5]">
                    {tOnb('preferredHeading', { count: activeGapAnalysis.preferredSkillsStatus.length })}
                  </div>
                  <div className="space-y-1.5">
                    {activeGapAnalysis.preferredSkillsStatus.map((p) => (
                      <div key={p.skill_id} className="p-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                        <span className="font-bold text-[#1E293B]">{p.skill_name}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${p.possessed ? 'bg-emerald-50 text-[#16A34A]' : 'bg-amber-50 text-[#92400E]'}`}>
                          {p.possessed ? tOnb('possessedTag') : tOnb('recommendedTag')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            {/* Step 10: 5-Level Personalized Learning Sequence */}
            <Card className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                  {tOnb('fiveLevelHeading', { done: completedLearningIds.length, total: fiveLevelPlan.length })}
                </h3>
                <p className="text-xs text-[#475569]">
                  {tOnb('fiveLevelSubtitle')}
                </p>
              </div>

              <div className="space-y-4">
                {([1, 2, 3, 4, 5] as const).map((lvl) => {
                  const lvlSteps = fiveLevelPlan.filter((s) => s.level === lvl);
                  if (lvlSteps.length === 0) return null;
                  return (
                    <div key={lvl} className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-3">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#4F46E5]">
                        {lvlSteps[0].levelTitle}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {lvlSteps.map((step) => (
                          <div key={step.step_id} className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-[#1E293B]">{step.topic}</span>
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#1E293B]">
                                {step.priority}
                              </span>
                            </div>
                            <p className="text-[#475569]">{step.explanation}</p>
                            <p className="text-[11px] text-[#1E293B]">
                              <strong>{tOnb('taskLabel')}</strong> {step.practicalTask}
                            </p>
                            {step.prerequisites.length > 0 && (
                              <p className="text-[11px] text-[#475569]">
                                <strong>{tOnb('prerequisitesLabel')}</strong> {step.prerequisites.join(', ')}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                              {step.resourceStatus === 'AVAILABLE' && step.resourceUrl ? (
                                <a
                                  href={step.resourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-bold text-[#4F46E5] underline inline-flex items-center gap-1"
                                >
                                  {step.resourceTitle || step.resourceProvider} <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                <span className="text-[11px] text-[#475569]">
                                  {tOnb('noLinkNeeded')}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggleLearningStep(step.step_id)}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                                  step.completed
                                    ? 'bg-emerald-50 text-[#16A34A] border-emerald-300'
                                    : 'bg-white text-[#1E293B] border-slate-300 hover:border-[#4F46E5]'
                                }`}
                              >
                                {step.completed ? tOnb('markedComplete') : tOnb('markComplete')}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <Button type="button" variant="outline" onClick={() => handleStageJump('career')} className="rounded-xl">
                  <ArrowLeft className="w-4 h-4 mr-1.5" /> {tOnb('backToCareerRoles')}
                </Button>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isCompleting}
                    onClick={() => handleFinishOnboarding(ROUTES.app.opportunities.jobs)}
                    className="rounded-xl text-xs font-bold"
                  >
                    <Briefcase className="w-3.5 h-3.5 mr-1.5" /> {tOnb('exploreJobs')}
                  </Button>
                  <Button
                    type="button"
                    variant="accent"
                    disabled={isCompleting}
                    onClick={() => handleFinishOnboarding(ROUTES.app.dashboard)}
                    className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold"
                  >
                    {isCompleting ? tOnb('saving') : tOnb('completeOnboarding')} <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
