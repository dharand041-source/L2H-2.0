'use client';

import { Link } from '@/i18n/navigation';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';
import { formatDynamicWorkMode } from '@/i18n/dynamic-labels';

import {
  Camera,
  CheckCircle2,
  AlertTriangle,
  User,
  Target,
  Briefcase,
  GraduationCap,
  FileText,
  ShieldCheck,
  Award,
  Sparkles,
  MapPin,
  Phone,
  Mail,
  Plus,
  Trash2,
  BookOpen,
  Code2,
  Database,
  Cpu,
  Lock,
  ExternalLink,
  Download,
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { CAREER_ROLES_CATALOG, getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ResumeStore, ResumeVersion } from '@/lib/resume';
import { SettingsStore } from '@/lib/settings';
import { readR2ConfirmedSkills, readSessionResumeSummary } from '@/lib/r2/workflow-state';

interface EducationRecord {
  id: string;
  institution: string;
  degree: string;
  department: string;
  graduation_year: number | '';
  cgpa: string;
}

interface UnifiedProfilePayload {
  profile?: {
    full_name?: string;
    headline?: string;
    bio?: string;
    phone?: string;
    location?: string;
    avatar_url?: string;
    portfolio_url?: string;
    github_url?: string;
    linkedin_url?: string;
    career_interests?: string[];
    education?: EducationRecord[];
  };
  preferences?: {
    target_role_slug?: string;
    preferred_locations?: string[];
    preferred_work_modes?: string[];
    experience_level?: string;
    employment_preference?: string;
    profile_visibility?: 'PRIVATE' | 'RECRUITER_OPT_IN' | 'PUBLIC';
  };
  r2?: {
    resume_status?: string;
    latest_resume?: {
      resume_id?: string;
      file_name: string;
      file_type: string;
      created_at: string;
      education_count: number;
      experience_count: number;
      projects_count: number;
    } | null;
    resume_extracted_skills?: Array<{ skill_id: string; canonical_name: string; is_confirmed?: boolean }>;
    learner_confirmed_skills?: Array<{ skill_id: string; canonical_name: string; is_confirmed?: boolean }>;
  };
  r1?: {
    verified_skills?: string[];
    badges?: Array<{
      badge_id: string;
      verified_skill: string;
      role_slug: string;
      challenge_id: string;
      badge_title: string;
      status: string;
      evidence_reference: string;
      award_date: string;
    }>;
    total_completed_challenges?: number;
  };
  learning_hub?: {
    in_progress_skills?: string[];
    completed_count?: number;
    opened_count?: number;
  };
}

const PROFILE_EXTENDED_KEY = 'l2h_profile_extended_v1';
const PROFILE_BIO_KEY = 'l2h_profile_bio_v1';

function getSymbolicBadgeIcon(skillName: string) {
  const lower = (skillName || '').toLowerCase();
  if (lower.includes('sql') || lower.includes('data')) return Database;
  if (lower.includes('ml') || lower.includes('ai') || lower.includes('machine')) return Cpu;
  if (lower.includes('python') || lower.includes('code') || lower.includes('js')) return Code2;
  return Award;
}

export default function CandidateProfilePage() {
  const { state, updateState, setTargetRole } = useCandidateState();
  const locale = useLocale();
  const tAcc = useTranslations('Account');
  const tCommon = useTranslations('Common');
  const tDyn = useTranslations('Dynamic');
  const currentRole = getCareerBySlug(state.targetCareerSlug);

  // Personal info
  const [name, setName] = useState(state.user.name);
  const [headline, setHeadline] = useState(state.user.headline);
  const [about, setAbout] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(state.user.avatarUrl);

  // Education
  const [educationList, setEducationList] = useState<EducationRecord[]>([]);
  const [eduForm, setEduForm] = useState<Omit<EducationRecord, 'id'>>({
    institution: '',
    degree: '',
    department: '',
    graduation_year: new Date().getFullYear(),
    cgpa: '',
  });
  const [showEduForm, setShowEduForm] = useState(false);

  // Career Preferences & Privacy
  const [targetRoleSlug, setTargetRoleSlug] = useState(state.targetCareerSlug || 'full-stack-developer');
  const [preferredLocationsText, setPreferredLocationsText] = useState('');
  const [preferredWorkModes, setPreferredWorkModes] = useState<string[]>(['Remote', 'Hybrid']);
  const [employmentPreference, setEmploymentPreference] = useState<string>('ALL');
  const [experienceLevel, setExperienceLevel] = useState<string>('Entry-Level');
  const [careerInterests, setCareerInterests] = useState<string[]>([]);
  const [interestInput, setInterestInput] = useState('');
  const [profileVisibility, setProfileVisibility] = useState<'PRIVATE' | 'RECRUITER_OPT_IN' | 'PUBLIC'>('PRIVATE');

  // Connected R1 / R2 / Learning / Resume snapshots
  const [unified, setUnified] = useState<UnifiedProfilePayload | null>(null);
  const [activeResume, setActiveResume] = useState<ResumeVersion | null>(null);
  const [selectedBadge, setSelectedBadge] = useState<NonNullable<NonNullable<UnifiedProfilePayload['r1']>['badges']>[number] | null>(null);

  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const learnerUid = state.user.email || state.user.id || 'demo-learner';

  // Hydrate from local cache, unified FastAPI profile, and Supabase
  useEffect(() => {
    setName(state.user.name);
    setHeadline(state.user.headline);
    setAvatarUrl(state.user.avatarUrl);
    if (state.targetCareerSlug) setTargetRoleSlug(state.targetCareerSlug);
    setActiveResume(ResumeStore.getActiveVersion());

    if (typeof window !== 'undefined') {
      const cachedBio = window.localStorage.getItem(PROFILE_BIO_KEY);
      if (cachedBio !== null) setAbout(cachedBio);

      try {
        const rawExt = window.localStorage.getItem(PROFILE_EXTENDED_KEY);
        if (rawExt) {
          const ext = JSON.parse(rawExt);
          if (ext.phone) setPhone(ext.phone);
          if (ext.location) setLocation(ext.location);
          if (ext.portfolioUrl) setPortfolioUrl(ext.portfolioUrl);
          if (ext.githubUrl) setGithubUrl(ext.githubUrl);
          if (ext.linkedinUrl) setLinkedinUrl(ext.linkedinUrl);
          if (Array.isArray(ext.education)) setEducationList(ext.education);
          if (Array.isArray(ext.careerInterests)) setCareerInterests(ext.careerInterests);
          if (Array.isArray(ext.preferredWorkModes)) setPreferredWorkModes(ext.preferredWorkModes);
          if (Array.isArray(ext.preferredLocations)) setPreferredLocationsText(ext.preferredLocations.join(', '));
          if (ext.employmentPreference) setEmploymentPreference(ext.employmentPreference);
          if (ext.experienceLevel) setExperienceLevel(ext.experienceLevel);
          if (ext.profileVisibility) setProfileVisibility(ext.profileVisibility);
        }
      } catch {}
    }

    // Load unified profile from backend
    fetch(`/api/profile/unified?user_id=${encodeURIComponent(learnerUid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: UnifiedProfilePayload | null) => {
        if (!data) return;
        setUnified(data);
        const p = data.profile;
        if (p) {
          if (p.full_name && !state.user.name) setName(p.full_name);
          if (p.headline && !state.user.headline) setHeadline(p.headline);
          if (p.bio) setAbout((prev) => prev || p.bio || '');
          if (p.phone) setPhone((prev) => prev || p.phone || '');
          if (p.location) setLocation((prev) => prev || p.location || '');
          if (p.portfolio_url) setPortfolioUrl((prev) => prev || p.portfolio_url || '');
          if (p.github_url) setGithubUrl((prev) => prev || p.github_url || '');
          if (p.linkedin_url) setLinkedinUrl((prev) => prev || p.linkedin_url || '');
          if (Array.isArray(p.career_interests) && p.career_interests.length > 0) {
            setCareerInterests((prev) => (prev.length > 0 ? prev : p.career_interests || []));
          }
          if (Array.isArray(p.education) && p.education.length > 0) {
            setEducationList((prev) => (prev.length > 0 ? prev : p.education || []));
          }
        }
        const prefs = data.preferences;
        if (prefs) {
          if (prefs.target_role_slug) setTargetRoleSlug((prev) => prev || prefs.target_role_slug || '');
          if (Array.isArray(prefs.preferred_locations) && prefs.preferred_locations.length > 0) {
            setPreferredLocationsText((prev) => prev || prefs.preferred_locations!.join(', '));
          }
          if (Array.isArray(prefs.preferred_work_modes) && prefs.preferred_work_modes.length > 0) {
            setPreferredWorkModes(prefs.preferred_work_modes);
          }
          if (prefs.employment_preference) setEmploymentPreference(prefs.employment_preference);
          if (prefs.experience_level) setExperienceLevel(prefs.experience_level);
          if (prefs.profile_visibility) setProfileVisibility(prefs.profile_visibility);
        }
      })
      .catch(() => {});

    // Load Supabase profile & education if configured
    if (isSupabaseConfigured()) {
      supabase.auth.getUser().then(async ({ data: { user } }) => {
        if (!user) return;
        const { data: prof } = await supabase
          .from('profiles')
          .select('bio, phone, location, is_public_profile, preferred_work_modes')
          .eq('id', user.id)
          .maybeSingle();

        if (prof) {
          if (prof.bio) {
            setAbout(prof.bio);
            if (typeof window !== 'undefined') window.localStorage.setItem(PROFILE_BIO_KEY, prof.bio);
          }
          if (prof.phone) setPhone((prev) => prev || prof.phone);
          if (prof.location) setLocation((prev) => prev || prof.location);
          if (typeof prof.is_public_profile === 'boolean') {
            setProfileVisibility((prev) => (prof.is_public_profile ? 'PUBLIC' : prev));
          }
        }

        const { data: eduRows } = await supabase
          .from('education')
          .select('id, institution, degree, field_of_study, end_year, grade')
          .eq('user_id', user.id)
          .order('end_year', { ascending: false });

        if (Array.isArray(eduRows) && eduRows.length > 0) {
          const mapped: EducationRecord[] = eduRows.map((row: any) => ({
            id: String(row.id),
            institution: row.institution || '',
            degree: row.degree || '',
            department: row.field_of_study || '',
            graduation_year: row.end_year || '',
            cgpa: row.grade || '',
          }));
          setEducationList((prev) => (prev.length > 0 ? prev : mapped));
        }
      });
    }
  }, [state.user.name, state.user.headline, state.user.avatarUrl, state.targetCareerSlug, learnerUid]);

  // Distinct 4-tier skill lists
  const localR2Skills = useMemo(() => readR2ConfirmedSkills(), []);
  const sessionResume = useMemo(() => readSessionResumeSummary(), []);

  const resumeExtractedSkills = useMemo(() => {
    const apiList = unified?.r2?.resume_extracted_skills || [];
    const source = apiList.length > 0 ? apiList : localR2Skills.filter((s) => s.source_type === 'RESUME');
    return Array.from(new Set(source.map((s) => s.canonical_name))).sort();
  }, [unified, localR2Skills]);

  const learnerConfirmedSkills = useMemo(() => {
    const apiList = unified?.r2?.learner_confirmed_skills || [];
    const source = apiList.length > 0 ? apiList : localR2Skills.filter((s) => s.is_confirmed);
    return Array.from(new Set(source.map((s) => s.canonical_name))).sort();
  }, [unified, localR2Skills]);

  const r1VerifiedSkills = useMemo(() => {
    return unified?.r1?.verified_skills || [];
  }, [unified]);

  const learningInProgressSkills = useMemo(() => {
    return unified?.learning_hub?.in_progress_skills || [];
  }, [unified]);

  const r1Badges = useMemo(() => {
    return (unified?.r1?.badges || []).filter((b) => b.status === 'EARNED');
  }, [unified]);

  const latestResumeInfo = useMemo(() => {
    if (unified?.r2?.latest_resume) {
      return {
        resumeId: unified.r2.latest_resume.resume_id,
        fileName: unified.r2.latest_resume.file_name,
        fileType: unified.r2.latest_resume.file_type,
        uploadedAt: unified.r2.latest_resume.created_at,
        status: unified.r2.resume_status || 'PARSED',
      };
    }
    if (sessionResume) {
      return {
        resumeId: undefined,
        fileName: sessionResume.file_name,
        fileType: sessionResume.file_type,
        uploadedAt: '',
        status: sessionResume.status || 'PARSED',
      };
    }
    if (activeResume) {
      return {
        resumeId: undefined,
        fileName: activeResume.fileName,
        fileType: activeResume.fileType,
        uploadedAt: activeResume.createdAt,
        status: 'STORED',
      };
    }
    return null;
  }, [unified, sessionResume, activeResume]);

  const [resumeDownloadNote, setResumeDownloadNote] = useState<string | null>(null);
  const handleDownloadPrivateResume = async () => {
    if (!latestResumeInfo?.resumeId) return;
    setResumeDownloadNote(null);
    try {
      const res = await fetch(`/api/r4/resumes/${encodeURIComponent(latestResumeInfo.resumeId)}/download-url`);
      const data = await res.json();
      if (!res.ok || !data?.download_url) {
        setResumeDownloadNote(data?.detail || data?.error || 'Private resume download unavailable.');
        return;
      }
      window.open(data.download_url, '_blank', 'noopener,noreferrer');
      setResumeDownloadNote(`Issued private signed link (expires in ${data.expires_in_seconds || 60}s).`);
    } catch {
      setResumeDownloadNote('Could not generate signed resume download link.');
    }
  };

  // Real Profile Completion % based strictly on actual completed fields
  const completionPct = useMemo(() => {
    let score = 0;
    if (name && name.trim().length > 0) score += 15;
    if (avatarUrl) score += 10;
    if (phone.trim().length >= 7 && location.trim().length >= 2) score += 10;
    if (headline && headline.trim().length > 0) score += 10;
    if (about && about.trim().length >= 10) score += 10;
    if (educationList.length > 0) score += 15;
    if (targetRoleSlug && preferredWorkModes.length > 0) score += 10;
    if (latestResumeInfo) score += 10;
    if (learnerConfirmedSkills.length > 0 || r1VerifiedSkills.length > 0) score += 10;
    return Math.min(100, score);
  }, [
    name,
    avatarUrl,
    phone,
    location,
    headline,
    about,
    educationList.length,
    targetRoleSlug,
    preferredWorkModes.length,
    latestResumeInfo,
    learnerConfirmedSkills.length,
    r1VerifiedSkills.length,
  ]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setSaveError('Please upload a valid image file (PNG, JPG, WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 256;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
          setAvatarUrl(dataUrl);
          updateState({ user: { ...state.user, avatarUrl: dataUrl } });
          triggerSaveIndicator();
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    setAvatarUrl(undefined);
    updateState({ user: { ...state.user, avatarUrl: undefined } });
    triggerSaveIndicator();
  };

  const triggerSaveIndicator = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleToggleWorkMode = (mode: string) => {
    setPreferredWorkModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  const handleAddInterest = () => {
    const clean = interestInput.trim();
    if (!clean || careerInterests.includes(clean)) return;
    setCareerInterests((prev) => [...prev, clean]);
    setInterestInput('');
  };

  const handleAddEducation = () => {
    if (!eduForm.institution.trim() || !eduForm.degree.trim()) {
      setSaveError('Please enter at least Institution and Degree for your education entry.');
      return;
    }
    setSaveError(null);
    const entry: EducationRecord = {
      id: `edu-${Date.now()}`,
      institution: eduForm.institution.trim(),
      degree: eduForm.degree.trim(),
      department: eduForm.department.trim(),
      graduation_year: eduForm.graduation_year,
      cgpa: eduForm.cgpa.trim(),
    };
    setEducationList((prev) => [entry, ...prev]);
    setEduForm({
      institution: '',
      degree: '',
      department: '',
      graduation_year: new Date().getFullYear(),
      cgpa: '',
    });
    setShowEduForm(false);
  };

  const handleRemoveEducation = (id: string) => {
    setEducationList((prev) => prev.filter((e) => e.id !== id));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);

    const parsedLocations = preferredLocationsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    updateState({
      user: {
        ...state.user,
        name,
        headline,
        avatarUrl: avatarUrl || undefined,
      },
    });

    if (targetRoleSlug && targetRoleSlug !== state.targetCareerSlug) {
      await setTargetRole(targetRoleSlug);
    }

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PROFILE_BIO_KEY, about);
      window.localStorage.setItem(
        PROFILE_EXTENDED_KEY,
        JSON.stringify({
          phone,
          location,
          portfolioUrl,
          githubUrl,
          linkedinUrl,
          education: educationList,
          careerInterests,
          preferredWorkModes,
          preferredLocations: parsedLocations,
          employmentPreference,
          experienceLevel,
          profileVisibility,
        })
      );
    }

    SettingsStore.saveSettings({
      preferredLocations: parsedLocations,
      workModePreference:
        preferredWorkModes.length === 1
          ? (preferredWorkModes[0].toUpperCase() as 'REMOTE' | 'HYBRID' | 'ONSITE')
          : 'ANY',
      employmentTypePreference:
        employmentPreference === 'FULL_TIME' || employmentPreference === 'INTERNSHIP'
          ? employmentPreference
          : 'ANY',
      allowEmployerSkillReceipts: profileVisibility !== 'PRIVATE',
    });

    let failed = false;

    // 1. Persist to FastAPI Unified Profile Store
    try {
      const detailsPayload = {
        section: 'details',
        user_id: learnerUid,
        full_name: name,
        headline,
        bio: about,
        phone,
        location,
        avatar_url: avatarUrl || '',
        portfolio_url: portfolioUrl,
        github_url: githubUrl,
        linkedin_url: linkedinUrl,
        career_interests: careerInterests,
        education: educationList.map((e) => ({
          id: e.id,
          institution: e.institution,
          degree: e.degree,
          department: e.department,
          graduation_year: e.graduation_year === '' ? null : Number(e.graduation_year),
          cgpa: e.cgpa || null,
        })),
      };

      const prefsPayload = {
        section: 'preferences',
        user_id: learnerUid,
        target_role_slug: targetRoleSlug,
        preferred_locations: parsedLocations,
        preferred_work_modes: preferredWorkModes,
        experience_level: experienceLevel,
        employment_preference: employmentPreference,
        profile_visibility: profileVisibility,
      };

      const mappedShareVisibility =
        profileVisibility === 'PUBLIC'
          ? 'PUBLIC_LINK'
          : profileVisibility === 'RECRUITER_OPT_IN'
          ? 'RECRUITER_SHARED'
          : 'PRIVATE';

      await Promise.all([
        fetch('/api/profile/unified', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
          body: JSON.stringify(detailsPayload),
        }),
        fetch('/api/profile/unified', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
          body: JSON.stringify(prefsPayload),
        }),
        fetch('/api/r4/portfolio/sharing', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
          body: JSON.stringify({ visibility: mappedShareVisibility }),
        }),
      ]);
    } catch {
      // Local persistence already completed
    }

    // 2. Persist to Supabase `profiles` and `education` when configured
    if (isSupabaseConfigured()) {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { error: upsertError } = await supabase.from('profiles').upsert(
            {
              id: user.id,
              full_name: name || 'Candidate',
              headline,
              bio: about,
              phone: phone || null,
              location: location || null,
              avatar_url: avatarUrl || null,
              is_public_profile: profileVisibility === 'PUBLIC',
              preferred_work_modes: preferredWorkModes.map((m) => m.toUpperCase()),
              target_career_slug: targetRoleSlug,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          );
          if (upsertError) {
            failed = true;
            setSaveError(`Saved locally, but cloud sync failed: ${upsertError.message}`);
          } else if (educationList.length > 0) {
            await supabase.from('education').delete().eq('user_id', user.id);
            const rowsToInsert = educationList.map((e) => {
              const yr = Number(e.graduation_year) || new Date().getFullYear();
              return {
                user_id: user.id,
                institution: e.institution,
                degree: e.degree,
                field_of_study: e.department || 'General',
                start_year: Math.max(1950, yr - 4),
                end_year: yr,
                grade: e.cgpa || null,
                is_current: yr >= new Date().getFullYear(),
              };
            });
            await supabase.from('education').insert(rowsToInsert);
          }
        }
      } catch (err) {
        failed = true;
        setSaveError(
          err instanceof Error
            ? `Saved locally, but could not reach Supabase: ${err.message}`
            : 'Saved locally, but cloud sync could not complete.'
        );
      }
    }

    setIsSaving(false);
    if (!failed) {
      triggerSaveIndicator();
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
        aria-label="Upload profile image"
      />

      {/* Page Header */}
      <div className="border-b border-slate-900/10 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="orange">{tAcc('profBadge')}</Badge>
            <span className="text-xs font-semibold text-brand-ink/60 uppercase tracking-wider">
              {tAcc('profTagline')}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-brand-ink">
            {tAcc('profileTitle')}
          </h1>
          <p className="text-sm sm:text-base text-brand-ink/75 max-w-2xl mt-1">
            {tAcc('profileSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button variant="primary" size="md" onClick={handleSave} disabled={isSaving}>
            {isSaving ? tAcc('profSavingBtn') : tAcc('profSaveBtn')}
          </Button>
        </div>
      </div>

      {saveError && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-300 text-xs font-semibold text-red-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {saved && (
        <div className="p-3.5 rounded-2xl bg-brand-mint/70 border border-slate-900/10 text-xs font-bold text-brand-ink flex items-center justify-between shadow-editorial-sm">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-brand-ink" /> {tAcc('profSavedBanner')}
          </span>
          <span className="uppercase text-[10px] font-mono">{tAcc('profSyncedTag')}</span>
        </div>
      )}

      {/* Identity & Completion Hero */}
      <div className="bg-white rounded-3xl border border-slate-900/10 p-6 sm:p-8 shadow-editorial">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="relative group cursor-pointer shrink-0"
              title={tAcc('profUpdatePhoto')}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name || tAcc('profileTitle')}
                  className="w-24 h-24 rounded-full object-cover border-2 border-slate-900/15 shadow-editorial-sm bg-brand-paper"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-brand-orange text-white font-display text-4xl flex items-center justify-center shadow-editorial-sm">
                  {name ? name.charAt(0).toUpperCase() : 'C'}
                </div>
              )}

              <div className="absolute inset-0 rounded-full bg-brand-ink/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all text-white backdrop-blur-[1px]">
                <Camera className="w-5 h-5 mb-0.5 text-brand-yellow" />
                <span className="text-[9px] font-bold uppercase tracking-wider">{tAcc('profChangePhoto')}</span>
              </div>
            </div>

            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="yellow">{currentRole?.title || tAcc('profSelectTargetCareer')}</Badge>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-ink/65">
                  <Lock className="w-3 h-3 text-brand-orange" />
                  {profileVisibility === 'PRIVATE'
                    ? tAcc('profVisPrivate')
                    : profileVisibility === 'RECRUITER_OPT_IN'
                    ? tAcc('profVisRecruiter')
                    : tAcc('profVisPublic')}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-ink truncate">
                {name || tAcc('profCandidateNameFallback')}
              </h2>
              <p className="text-xs font-semibold text-brand-orange">
                {headline || tAcc('profAddHeadline')}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-brand-ink/70 pt-0.5">
                {state.user.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" /> {state.user.email}
                  </span>
                )}
                {location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {location}
                  </span>
                )}
                {phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> {phone}
                  </span>
                )}
              </div>
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1 rounded-xl text-[11px] font-bold bg-brand-cream border border-slate-900/10 hover:bg-brand-yellow/40 transition-colors"
                >
                  {tAcc('profUpdatePhoto')}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="px-3 py-1 rounded-xl text-[11px] font-bold bg-white text-brand-rose border border-slate-900/10 hover:bg-brand-blush/40 transition-colors"
                  >
                    {tAcc('profRemovePhoto')}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Profile Completion Card */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-brand-cream/75 border border-slate-900/10 space-y-2.5 text-center">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/60 block">
              {tAcc('profCompleteness')}
            </span>
            <div className="font-display text-4xl font-bold text-brand-ink">{completionPct}%</div>
            <div className="w-full bg-white h-2.5 rounded-full border border-slate-900/10 overflow-hidden">
              <div
                className="bg-brand-orange h-full rounded-full transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <p className="text-[11px] text-brand-ink/70">
              {tAcc('profCompletenessDesc')}
            </p>
          </div>
        </div>
      </div>

      {/* Main Two-Column Profile Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Columns: Personal Info, Education, Skills Breakdown, Achievements */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Personal Information */}
          <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-900/10 pb-3">
              <User className="w-4 h-4 text-brand-orange" />
              <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
                {tAcc('profPersonalInfo')}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-brand-ink/75 mb-1">{tAcc('profFullName')}</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={tAcc('profFullNamePlaceholder')}
                  className="w-full px-3.5 py-2.5 bg-brand-cream/55 border border-slate-900/15 text-xs font-semibold text-brand-ink focus:outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-ink/75 mb-1">
                  {tAcc('profEmailLabel')}
                </label>
                <input
                  type="email"
                  value={state.user.email || ''}
                  readOnly
                  className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-900/10 text-xs font-medium text-brand-ink/60 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-ink/75 mb-1">
                  {tAcc('profPhoneLabel')} <span className="text-[10px] font-normal text-brand-ink/55">{tAcc('profPrivateHint')}</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 bg-brand-cream/55 border border-slate-900/15 text-xs font-semibold text-brand-ink focus:outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-ink/75 mb-1">{tAcc('profLocationLabel')}</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={tAcc('profLocationPlaceholder')}
                  className="w-full px-3.5 py-2.5 bg-brand-cream/55 border border-slate-900/15 text-xs font-semibold text-brand-ink focus:outline-none focus:border-brand-orange"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-ink/75 mb-1">
                {tAcc('profHeadlineLabel')}
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder={tAcc('profHeadlinePlaceholder')}
                className="w-full px-3.5 py-2.5 bg-brand-cream/55 border border-slate-900/15 text-xs font-semibold text-brand-ink focus:outline-none focus:border-brand-orange"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-ink/75 mb-1">
                {tAcc('profIntroLabel')}
              </label>
              <textarea
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                rows={3}
                placeholder={tAcc('profIntroPlaceholder')}
                className="w-full px-3.5 py-2.5 bg-brand-cream/55 border border-slate-900/15 text-xs font-medium text-brand-ink focus:outline-none focus:border-brand-orange leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-brand-ink/70 mb-1">{tAcc('profGithubLabel')}</label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className="w-full px-3 py-2 bg-brand-cream/45 border border-slate-900/15 text-xs text-brand-ink focus:outline-none focus:border-brand-orange"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-brand-ink/70 mb-1">{tAcc('profLinkedinLabel')}</label>
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full px-3 py-2 bg-brand-cream/45 border border-slate-900/15 text-xs text-brand-ink focus:outline-none focus:border-brand-orange"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-brand-ink/70 mb-1">{tAcc('profPortfolioLabel')}</label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://your-portfolio.dev"
                  className="w-full px-3 py-2 bg-brand-cream/45 border border-slate-900/15 text-xs text-brand-ink focus:outline-none focus:border-brand-orange"
                />
              </div>
            </div>
          </div>

          {/* 2. Education History */}
          <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-4">
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-brand-orange" />
                <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
                  {tAcc('profEduHistoryCount', { count: educationList.length })}
                </h3>
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowEduForm((v) => !v)}>
                <Plus className="w-3.5 h-3.5 mr-1" /> {showEduForm ? tCommon('cancel') : tAcc('profAddEducation')}
              </Button>
            </div>

            {showEduForm && (
              <div className="p-4 rounded-2xl bg-brand-cream/65 border border-slate-900/10 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={eduForm.institution}
                    onChange={(e) => setEduForm((f) => ({ ...f, institution: e.target.value }))}
                    placeholder={tAcc('profEduInstPlaceholder')}
                    className="px-3 py-2 bg-white border border-slate-900/15 text-xs font-semibold text-brand-ink"
                  />
                  <input
                    type="text"
                    value={eduForm.degree}
                    onChange={(e) => setEduForm((f) => ({ ...f, degree: e.target.value }))}
                    placeholder={tAcc('profEduDegreePlaceholder')}
                    className="px-3 py-2 bg-white border border-slate-900/15 text-xs font-semibold text-brand-ink"
                  />
                  <input
                    type="text"
                    value={eduForm.department}
                    onChange={(e) => setEduForm((f) => ({ ...f, department: e.target.value }))}
                    placeholder={tAcc('profEduDeptPlaceholder')}
                    className="px-3 py-2 bg-white border border-slate-900/15 text-xs text-brand-ink"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1950}
                      max={2040}
                      value={eduForm.graduation_year}
                      onChange={(e) =>
                        setEduForm((f) => ({
                          ...f,
                          graduation_year: e.target.value ? Number(e.target.value) : '',
                        }))
                      }
                      placeholder={tAcc('profEduYearPlaceholder')}
                      className="px-3 py-2 bg-white border border-slate-900/15 text-xs text-brand-ink"
                    />
                    <input
                      type="text"
                      value={eduForm.cgpa}
                      onChange={(e) => setEduForm((f) => ({ ...f, cgpa: e.target.value }))}
                      placeholder={tAcc('profEduCgpaPlaceholder')}
                      className="px-3 py-2 bg-white border border-slate-900/15 text-xs text-brand-ink"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button variant="primary" size="sm" onClick={handleAddEducation}>
                    {tAcc('profAddToEduBtn')}
                  </Button>
                </div>
              </div>
            )}

            {educationList.length === 0 ? (
              <div className="p-4 rounded-2xl bg-brand-cream/55 border border-slate-900/10 text-xs text-brand-ink/70">
                {tAcc('profNoEduDesc')}
              </div>
            ) : (
              <div className="space-y-3">
                {educationList.map((edu) => (
                  <div
                    key={edu.id}
                    className="p-4 rounded-2xl bg-brand-cream/55 border border-slate-900/10 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-sm text-brand-ink">{edu.institution}</div>
                      <div className="text-xs font-semibold text-brand-orange">
                        {edu.degree}
                        {edu.department ? ` · ${edu.department}` : ''}
                      </div>
                      <div className="text-[11px] text-brand-ink/65">
                        {edu.graduation_year ? `${tAcc('profGradPrefix')} ${edu.graduation_year}` : tAcc('profGradNotSet')}
                        {edu.cgpa ? ` · ${tAcc('profCgpaPrefix')} ${edu.cgpa}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveEducation(edu.id)}
                      className="p-1.5 rounded-lg text-brand-ink/50 hover:text-brand-rose hover:bg-white transition-colors"
                      aria-label={`Remove ${edu.institution}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Skills Across 4 Separate Provenance Tiers */}
          <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-orange" />
                <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
                  {tAcc('profSkillsProvHeading')}
                </h3>
              </div>
              <Link href={ROUTES.app.resume.home} className="text-xs font-bold text-brand-orange hover:underline">
                {tAcc('profManageResumeSkills')}
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* R1 Verified */}
              <div className="p-4 rounded-2xl bg-brand-mint/35 border border-slate-900/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-brand-ink">{tAcc('profR1Verified')}</span>
                  <Badge variant="orange">{r1VerifiedSkills.length}</Badge>
                </div>
                {r1VerifiedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {r1VerifiedSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-1 rounded-full bg-white border border-slate-900/10 text-xs font-bold text-brand-ink inline-flex items-center gap-1"
                      >
                        <ShieldCheck className="w-3 h-3 text-emerald-700" /> {sk}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-brand-ink/70">
                    {tAcc('profR1Empty')}
                  </p>
                )}
              </div>

              {/* Learner Confirmed */}
              <div className="p-4 rounded-2xl bg-[#EEF2FF] border border-slate-900/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-brand-ink">{tAcc('profR2Confirmed')}</span>
                  <Badge variant="yellow">{learnerConfirmedSkills.length}</Badge>
                </div>
                {learnerConfirmedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {learnerConfirmedSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-1 rounded-full bg-white border border-slate-900/10 text-xs font-semibold text-brand-ink"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-brand-ink/70">{tAcc('profR2ConfirmedEmpty')}</p>
                )}
              </div>

              {/* Resume Extracted */}
              <div className="p-4 rounded-2xl bg-brand-cream/65 border border-slate-900/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-brand-ink">{tAcc('profR2Extracted')}</span>
                  <Badge variant="paper">{resumeExtractedSkills.length}</Badge>
                </div>
                {resumeExtractedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {resumeExtractedSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-1 rounded-full bg-white border border-slate-900/10 text-xs font-medium text-brand-ink/85"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-brand-ink/70">{tAcc('profR2ExtractedEmpty')}</p>
                )}
              </div>

              {/* Learning In Progress */}
              <div className="p-4 rounded-2xl bg-brand-yellow/30 border border-slate-900/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-brand-ink">{tAcc('profLearningNow')}</span>
                  <Badge variant="pink">{learningInProgressSkills.length}</Badge>
                </div>
                {learningInProgressSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {learningInProgressSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-1 rounded-full bg-white border border-slate-900/10 text-xs font-semibold text-brand-ink inline-flex items-center gap-1"
                      >
                        <BookOpen className="w-3 h-3 text-brand-orange" /> {sk}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-brand-ink/70">{tAcc('profLearningEmpty')}</p>
                )}
              </div>
            </div>
          </div>

          {/* 4. Achievements & Symbolic Badges */}
          <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-brand-orange" />
                <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
                  {tAcc('profAchievementsTitle')}
                </h3>
              </div>
              <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold text-brand-orange hover:underline">
                {tAcc('profOpenPortfolioLink')}
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                <span className="text-[10px] font-extrabold uppercase text-brand-ink/60 block">{tAcc('profEarnedBadges')}</span>
                <strong className="font-display text-2xl text-brand-ink">{r1Badges.length}</strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                <span className="text-[10px] font-extrabold uppercase text-brand-ink/60 block">{tAcc('profCompletedChallenges')}</span>
                <strong className="font-display text-2xl text-brand-ink">
                  {unified?.r1?.total_completed_challenges || 0}
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                <span className="text-[10px] font-extrabold uppercase text-brand-ink/60 block">{tAcc('profPortfolioEvidence')}</span>
                <Link href={ROUTES.app.skillProof.home} className="inline-flex items-center gap-1 font-bold text-brand-orange mt-1 hover:underline">
                  {tAcc('profInspectArtifacts')} <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {r1Badges.length > 0 ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2.5">
                  {r1Badges.map((b) => {
                    const Icon = getSymbolicBadgeIcon(b.verified_skill);
                    const isSelected = selectedBadge?.badge_id === b.badge_id;
                    return (
                      <button
                        key={b.badge_id}
                        type="button"
                        onClick={() => setSelectedBadge(isSelected ? null : b)}
                        title={`${b.badge_title} (${b.verified_skill})`}
                        className={`group inline-flex items-center gap-2 px-3 py-2 rounded-2xl border transition-all text-xs font-bold ${
                          isSelected
                            ? 'bg-brand-orange text-white border-brand-orange shadow-editorial-sm'
                            : 'bg-brand-mint/45 text-brand-ink border-slate-900/10 hover:bg-brand-mint/75'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-white text-brand-orange'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span>{b.verified_skill}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedBadge && (
                  <div className="p-4 rounded-2xl bg-brand-cream/70 border border-slate-900/10 text-xs space-y-1">
                    <div className="font-bold text-brand-ink">{selectedBadge.badge_title}</div>
                    <div className="text-brand-ink/75">
                      {tAcc('profSkillLabel')} <strong>{selectedBadge.verified_skill}</strong> &bull; {tAcc('profChallengeLabel')}{' '}
                      <code>{selectedBadge.challenge_id}</code> &bull; {tAcc('profAwardedLabel')} {selectedBadge.award_date.slice(0, 10)}
                    </div>
                    <Link
                      href={selectedBadge.evidence_reference || ROUTES.app.skillProof.home}
                      className="inline-flex items-center gap-1 font-bold text-brand-orange hover:underline"
                    >
                      {tAcc('profViewEvidenceRecord')}
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-brand-ink/70">
                {tAcc('profNoBadgesYet')}{' '}
                <Link href={ROUTES.app.practice.home} className="font-bold text-brand-orange hover:underline">
                  {tAcc('lbUniquePractice')}
                </Link>{' '}
                {tAcc('profToUnlockBadges')}
              </p>
            )}
          </div>
        </div>

        {/* Right 4 Columns: Career Preferences, Resume Card, Privacy */}
        <div className="lg:col-span-4 space-y-6">
          {/* Career Preferences */}
          <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-900/10 pb-3">
              <Target className="w-4 h-4 text-brand-orange" />
              <h3 className="font-display text-base font-bold uppercase text-brand-ink">
                {tAcc('profCareerPrefs')}
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-brand-ink/75 mb-1">{tAcc('profTargetRoleLabel')}</label>
                <select
                  value={targetRoleSlug}
                  onChange={(e) => setTargetRoleSlug(e.target.value)}
                  className="w-full px-3 py-2 bg-brand-cream/55 border border-slate-900/15 font-semibold text-brand-ink"
                >
                  {CAREER_ROLES_CATALOG.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-brand-ink/75 mb-1">
                  {tAcc('profPrefLocations')}
                </label>
                <input
                  type="text"
                  value={preferredLocationsText}
                  onChange={(e) => setPreferredLocationsText(e.target.value)}
                  placeholder="Chennai, Bengaluru, Remote"
                  className="w-full px-3 py-2 bg-brand-cream/55 border border-slate-900/15 text-brand-ink"
                />
              </div>

              <div>
                <label className="block font-bold text-brand-ink/75 mb-1.5">{tAcc('profWorkModePref')}</label>
                <div className="flex flex-wrap gap-2">
                  {['Remote', 'Hybrid', 'Onsite'].map((mode) => {
                    const active = preferredWorkModes.includes(mode);
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => handleToggleWorkMode(mode)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          active
                            ? 'bg-brand-orange text-white border-brand-orange'
                            : 'bg-brand-cream/55 text-brand-ink border-slate-900/10'
                        }`}
                      >
                        {formatDynamicWorkMode(mode, tDyn)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-brand-ink/75 mb-1">{tAcc('profEmpType')}</label>
                  <select
                    value={employmentPreference}
                    onChange={(e) => setEmploymentPreference(e.target.value)}
                    className="w-full px-2.5 py-2 bg-brand-cream/55 border border-slate-900/15 text-brand-ink font-semibold"
                  >
                    <option value="ALL">{tAcc('profAllTypes')}</option>
                    <option value="FULL_TIME">{tAcc('profFullTime')}</option>
                    <option value="INTERNSHIP">{tAcc('profInternship')}</option>
                    <option value="CONTRACT">{tAcc('profContract')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-brand-ink/75 mb-1">{tAcc('profExpLevel')}</label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full px-2.5 py-2 bg-brand-cream/55 border border-slate-900/15 text-brand-ink font-semibold"
                  >
                    <option value="Student / Entry-Level">{tAcc('profExpStudent')}</option>
                    <option value="0-2 Years">{tAcc('profExp0_2')}</option>
                    <option value="2-5 Years">{tAcc('profExp2_5')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-brand-ink/75 mb-1">{tAcc('profCareerInterests')}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={interestInput}
                    onChange={(e) => setInterestInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInterest();
                      }
                    }}
                    placeholder={tAcc('profInterestsPlaceholder')}
                    className="flex-1 px-3 py-1.5 bg-brand-cream/55 border border-slate-900/15 text-brand-ink"
                  />
                  <Button variant="outline" size="sm" onClick={handleAddInterest}>
                    {tAcc('profAddBtn')}
                  </Button>
                </div>
                {careerInterests.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {careerInterests.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-pink/35 border border-slate-900/10 text-[11px] font-semibold text-brand-ink"
                      >
                        {item}
                        <button
                          type="button"
                          onClick={() => setCareerInterests((prev) => prev.filter((x) => x !== item))}
                          className="text-brand-ink/60 hover:text-brand-rose"
                          aria-label={`Remove ${item}`}
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Resume Card */}
          <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-4">
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-orange" />
                <h3 className="font-display text-base font-bold uppercase text-brand-ink">
                  {tAcc('profResumeDocTitle')}
                </h3>
              </div>
              <Link href={ROUTES.app.resume.home} className="text-xs font-bold text-brand-orange hover:underline">
                {tAcc('profUpdateLink')}
              </Link>
            </div>

            {latestResumeInfo ? (
              <div className="p-4 rounded-2xl bg-brand-cream/65 border border-slate-900/10 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-brand-ink truncate">{latestResumeInfo.fileName}</span>
                  <Badge variant="yellow">{latestResumeInfo.status}</Badge>
                </div>
                <div className="text-[11px] text-brand-ink/65">
                  {tAcc('profFormatPrefix')} {latestResumeInfo.fileType}
                  {latestResumeInfo.uploadedAt
                    ? ` · ${tAcc('profUploadedPrefix')} ${new Date(latestResumeInfo.uploadedAt).toLocaleDateString()}`
                    : ''}
                </div>
                <div className="pt-1 flex flex-col gap-2">
                  {latestResumeInfo.resumeId && (
                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      onClick={handleDownloadPrivateResume}
                    >
                      <Download className="w-3.5 h-3.5 mr-1.5" /> {tAcc('profPrivateDownload')}
                    </Button>
                  )}
                  <Link href={ROUTES.app.resume.home} className="w-full">
                    <Button variant="outline" size="sm" fullWidth>
                      {tAcc('profUploadUpdated')}
                    </Button>
                  </Link>
                  {resumeDownloadNote && (
                    <p className="text-[11px] font-semibold text-brand-ink/75">{resumeDownloadNote}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-brand-cream/55 border border-slate-900/10 text-center space-y-2">
                <p className="text-xs text-brand-ink/70">{tAcc('profNoResumeYet')}</p>
                <Link href={ROUTES.app.resume.home}>
                  <Button variant="primary" size="sm" fullWidth>
                    {tAcc('profUploadResume')}
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Privacy & Recruiter Visibility */}
          <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-900/10 pb-3">
              <Briefcase className="w-4 h-4 text-brand-orange" />
              <h3 className="font-display text-base font-bold uppercase text-brand-ink">
                {tAcc('profPrivacyVisibility')}
              </h3>
            </div>

            <select
              value={profileVisibility}
              onChange={(e) =>
                setProfileVisibility(e.target.value as 'PRIVATE' | 'RECRUITER_OPT_IN' | 'PUBLIC')
              }
              className="w-full px-3 py-2 bg-brand-cream/55 border border-slate-900/15 text-xs font-bold text-brand-ink"
            >
              <option value="PRIVATE">{tAcc('profOptionPrivate')}</option>
              <option value="RECRUITER_OPT_IN">{tAcc('profOptionRecruiter')}</option>
              <option value="PUBLIC">{tAcc('profOptionPublic')}</option>
            </select>

            <p className="text-[11px] text-brand-ink/70 leading-relaxed">
              {tAcc('profPrivacyFooterNote')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
