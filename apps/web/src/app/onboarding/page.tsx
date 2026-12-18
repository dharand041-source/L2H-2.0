'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  ShieldCheck,
  Target,
  User,
  X,
} from 'lucide-react';
import { EditorialNav } from '@/components/layout/editorial-nav';
import { CareerRolePicker } from '@/components/career/career-role-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EDUCATION_OPTIONS, getCareerBySlug } from '@/lib/data/careers-data';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { supabase } from '@/lib/supabase';

const FULL_NAME_REGEX = /^[a-zA-Z\s.'-]{2,50}$/;

const WORK_STYLE_OPTIONS = [
  'Hands-on Coding & System Building',
  'Data Modeling, SQL & Analytics',
  'Visual Design, Media & User Experience',
  'Product Strategy, Growth & Operations',
  'Security Auditing, Testing & Embedded Hardware',
];

export default function OnboardingPage() {
  const router = useRouter();
  const { state, isHydrated, updateState, setTargetRole } = useCandidateState();

  const [step, setStep] = useState(1);
  const [candidateName, setCandidateName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [nameSubmittedAttempt, setNameSubmittedAttempt] = useState(false);

  const [education, setEducation] = useState<string>(EDUCATION_OPTIONS[0]);
  const [experienceLevel, setExperienceLevel] = useState('Student / Entry-Level');
  const [workStyle, setWorkStyle] = useState(WORK_STYLE_OPTIONS[0]);
  const [selectedRoleSlug, setSelectedRoleSlug] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;
    if (state.user.name && state.user.name !== 'Candidate' && !candidateName) {
      setCandidateName(state.user.name);
    }
    try {
      const savedProfile = localStorage.getItem('l2h_onboarding_profile');
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        if (parsed.education && EDUCATION_OPTIONS.includes(parsed.education)) {
          setEducation(parsed.education);
        }
        if (parsed.workStyle) setWorkStyle(parsed.workStyle);
        if (parsed.experienceLevel) setExperienceLevel(parsed.experienceLevel);
      }
    } catch {
      // Ignore storage read issues
    }
  }, [isHydrated, state.user.name]);

  const trimmedName = useMemo(() => candidateName.trim(), [candidateName]);
  const isNameValid = useMemo(() => FULL_NAME_REGEX.test(trimmedName), [trimmedName]);

  // Neutral until user types or blurs/submits
  const showNameError = (nameTouched || nameSubmittedAttempt) && !isNameValid;
  const showNameSuccess = (nameTouched || trimmedName.length > 0) && isNameValid;

  const selectedRole = selectedRoleSlug ? getCareerBySlug(selectedRoleSlug) : undefined;

  const handleNext = async () => {
    if (step === 1) {
      setNameSubmittedAttempt(true);
      setNameTouched(true);
      if (!isNameValid) return;

      if (typeof window !== 'undefined') {
        localStorage.setItem(
          'l2h_onboarding_profile',
          JSON.stringify({
            candidateName: trimmedName,
            education,
            experienceLevel,
            workStyle,
          })
        );
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (typeof window !== 'undefined') {
        localStorage.setItem(
          'l2h_onboarding_profile',
          JSON.stringify({
            candidateName: trimmedName,
            education,
            experienceLevel,
            workStyle,
          })
        );
      }
      setStep(3);
      return;
    }

    if (!selectedRoleSlug || isSaving) return;
    setIsSaving(true);

    try {
      await setTargetRole(selectedRoleSlug);

      const roleTitle = selectedRole?.title || 'Target Role';
      updateState((prev) => ({
        ...prev,
        user: {
          ...prev.user,
          name: trimmedName || prev.user.name,
          headline: `${roleTitle} Track`,
        },
      }));

      if (typeof window !== 'undefined') {
        localStorage.setItem(
          'l2h_onboarding_profile',
          JSON.stringify({
            candidateName: trimmedName,
            education,
            experienceLevel,
            workStyle,
            targetCareerSlug: selectedRoleSlug,
            completedAt: new Date().toISOString(),
          })
        );
      }

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase
            .from('profiles')
            .update({
              full_name: trimmedName || user.user_metadata?.full_name || 'Candidate',
              target_career_slug: selectedRoleSlug,
              headline: `${roleTitle} Track`,
              onboarding_completed: true,
              updated_at: new Date().toISOString(),
            })
            .eq('id', user.id);
        }
      } catch (err) {
        console.error('Failed to sync onboarding target role to Supabase profile:', err);
      }

      router.push(ROUTES.app.assessments.baseline);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <EditorialNav />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Progress Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge variant="yellow" className="mb-2">
              Onboarding &bull; Step {step} of 3
            </Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[#1E293B]">
              Personalize Your Career Journey
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {[1, 2, 3].map((num) => (
              <div
                key={num}
                className={`h-2.5 w-12 rounded-full transition-all ${
                  step >= num ? 'bg-[#4F46E5]' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        <Card className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
          {/* STEP 1: Identity & Education */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 text-[#4F46E5] font-bold text-xs uppercase tracking-wider mb-1">
                  <User className="w-4 h-4" /> Step 1 &bull; Identity &amp; Education
                </div>
                <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                  Tell Us About Yourself
                </h2>
                <p className="text-sm text-[#475569] mt-1">
                  We tailor role recommendations, diagnostics, and practice tracks to your background.
                </p>
              </div>

              <div className="space-y-5 max-w-2xl">
                {/* Full Name with Strict Neutral / Valid / Invalid States */}
                <div>
                  <label
                    htmlFor="candidate-full-name"
                    className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-2"
                  >
                    Your Full Name
                  </label>
                  <div className="relative">
                    <input
                      id="candidate-full-name"
                      type="text"
                      value={candidateName}
                      onChange={(e) => {
                        setCandidateName(e.target.value);
                        if (!nameTouched) setNameTouched(true);
                      }}
                      onBlur={() => setNameTouched(true)}
                      placeholder="e.g. Aarav Sharma"
                      aria-invalid={showNameError}
                      className={`w-full h-12 px-4 pr-11 rounded-xl border-2 text-sm font-semibold text-[#1E293B] bg-white focus:outline-none transition-colors ${
                        showNameError
                          ? 'border-[#DC2626] focus:border-[#DC2626]'
                          : showNameSuccess
                          ? 'border-[#16A34A] focus:border-[#16A34A]'
                          : 'border-slate-300 focus:border-[#4F46E5]'
                      }`}
                    />
                    {showNameSuccess && (
                      <span
                        aria-label="Valid full name"
                        className="w-6 h-6 rounded-full bg-[#16A34A] text-white flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                    {showNameError && (
                      <span
                        aria-label="Invalid full name"
                        className="w-6 h-6 rounded-full bg-[#DC2626] text-white flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2"
                      >
                        <X className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  {showNameError && (
                    <p className="text-xs font-semibold text-[#DC2626] mt-1.5" role="alert">
                      Enter a valid full name using letters only (min 2 characters)
                    </p>
                  )}
                </div>

                {/* Exact 9-Item Education & Degree Status Dropdown */}
                <div>
                  <label
                    htmlFor="education-status"
                    className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-2"
                  >
                    Education &amp; Degree Status
                  </label>
                  <div className="relative">
                    <GraduationCap className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      id="education-status"
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                      className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                    >
                      {EDUCATION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Current Experience & Work Style */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 text-[#4F46E5] font-bold text-xs uppercase tracking-wider mb-1">
                  <ShieldCheck className="w-4 h-4" /> Step 2 &bull; Experience &amp; Work Style
                </div>
                <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                  Where Are You Starting From?
                </h2>
                <p className="text-sm text-[#475569] mt-1">
                  This helps highlight best-fit roles before your baseline diagnostic.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                    Current Experience Stage
                  </label>
                  {[
                    'Student / Entry-Level',
                    '0–2 Years Early Career',
                    '2+ Years Switching Track',
                    'Self-Taught / Returning to Work',
                  ].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setExperienceLevel(lvl)}
                      className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all flex items-center justify-between ${
                        experienceLevel === lvl
                          ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#1E293B]'
                          : 'border-slate-200 bg-white text-[#475569] hover:border-[#4F46E5]/40'
                      }`}
                    >
                      <span>{lvl}</span>
                      {experienceLevel === lvl && <Check className="w-4 h-4 text-[#4F46E5]" />}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                    Preferred Work Focus
                  </label>
                  {WORK_STYLE_OPTIONS.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setWorkStyle(style)}
                      className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all flex items-center justify-between ${
                        workStyle === style
                          ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#1E293B]'
                          : 'border-slate-200 bg-white text-[#475569] hover:border-[#4F46E5]/40'
                      }`}
                    >
                      <span>{style}</span>
                      {workStyle === style && <Check className="w-4 h-4 text-[#4F46E5]" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Choose Career Goal */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[#4F46E5] font-bold text-xs uppercase tracking-wider mb-1">
                    <Target className="w-4 h-4" /> Step 3 &bull; Career Goal Selection
                  </div>
                  <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                    Choose Your Target Role
                  </h2>
                  <p className="text-sm text-[#475569] mt-1">
                    Select one career path to synchronize diagnostics, learning modules, coding practice, ATS resume checks, and jobs.
                  </p>
                </div>

                {selectedRole && (
                  <div className="px-4 py-2 rounded-xl bg-[#EEF2FF] border border-[#4F46E5] text-xs font-bold text-[#1E293B] shrink-0">
                    Selected: <span className="text-[#4F46E5]">{selectedRole.title}</span>
                  </div>
                )}
              </div>

              <CareerRolePicker
                selectedSlug={selectedRoleSlug}
                onSelect={setSelectedRoleSlug}
                education={education}
              />
            </div>
          )}

          {/* Navigation Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            {step > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(step - 1)}
                className="rounded-xl"
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Previous Step
              </Button>
            ) : (
              <div />
            )}

            <Button
              type="button"
              onClick={handleNext}
              disabled={(step === 1 && showNameError) || (step === 3 && (!selectedRoleSlug || isSaving))}
              className={`rounded-xl px-6 font-bold ${
                (step === 1 && showNameError) || (step === 3 && !selectedRoleSlug)
                  ? 'opacity-50 cursor-not-allowed bg-[#4F46E5] text-white'
                  : 'bg-[#4F46E5] hover:bg-[#4338CA] text-white'
              }`}
            >
              {step === 3 ? (
                <span>
                  {isSaving ? 'Saving Career Goal...' : 'Save Career Goal →'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  Next Step <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
}
