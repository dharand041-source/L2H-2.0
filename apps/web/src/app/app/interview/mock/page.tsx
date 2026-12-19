'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Mic,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  RemastoDifficulty,
  RemastoQuestionItem,
  RemastoRoundType,
  RemastoTurnScore,
  evaluateRemastoTurn,
  extractResumeHighlights,
  generateContextualFollowUp,
  generateRemastoInterviewSet,
} from '@/lib/assessment/interview-intelligence';
import { useCandidateState, getRoleUuid } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { getOpportunityById } from '@/lib/data/opportunities-data';
import { ResumeStore } from '@/lib/resume/resume-store';
import { InterviewHistoryStore } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { InterviewVoiceInput } from '@/components/interview/interview-voice-input';

interface CompletedTurnRecord {
  question: RemastoQuestionItem;
  answer: string;
  evaluation: RemastoTurnScore;
}

const ROUND_OPTIONS: Array<{
  id: RemastoRoundType;
  label: string;
  desc: string;
}> = [
  {
    id: 'WARM_UP',
    label: 'Warm-Up & Intro',
    desc: 'CV walkthrough, role motivation, and clarity check',
  },
  {
    id: 'ROLE_TECHNICAL',
    label: 'Role-Related Technical',
    desc: 'Architecture, trade-offs, and CV claim verification',
  },
  {
    id: 'BEHAVIORAL_STAR',
    label: 'Behavioral (STAR)',
    desc: 'Situation, Task, Action, and Quantified Result rounds',
  },
  {
    id: 'LIVE_CODING_CASE',
    label: 'Live Coding / Case',
    desc: 'Step-by-step problem triage, edge cases, and test strategy',
  },
];

const DIFFICULTY_OPTIONS: Array<{ id: RemastoDifficulty; label: string }> = [
  { id: 'BEGINNER', label: 'Beginner' },
  { id: 'INTERMEDIATE', label: 'Intermediate' },
  { id: 'ADVANCED', label: 'Advanced' },
];

function MockInterviewInner() {
  const searchParams = useSearchParams();
  const jobIdParam = searchParams.get('jobId');
  const roundParam = searchParams.get('round') as RemastoRoundType | null;
  const focusParam = searchParams.get('focus');

  const { state, updateState } = useCandidateState();
  const roleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(roleSlug);

  // 4-step Remasto Wizard Stage
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Ingested Resume + Optional JD
  const [resumeText, setResumeText] = useState<string>('');
  const [jobDescription, setJobDescription] = useState<string>('');
  const [preloadedJobTitle, setPreloadedJobTitle] = useState<string>('');

  // Step 2: Round & Difficulty
  const [roundType, setRoundType] = useState<RemastoRoundType>('ROLE_TECHNICAL');
  const [difficulty, setDifficulty] = useState<RemastoDifficulty>('INTERMEDIATE');

  // Step 3: Live Room
  const [questions, setQuestions] = useState<RemastoQuestionItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [candidateResponse, setCandidateResponse] = useState<string>('');
  const [isVoiceActive, setIsVoiceActive] = useState<boolean>(false);
  const [hasInjectedFollowUp, setHasInjectedFollowUp] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [completedTurns, setCompletedTurns] = useState<CompletedTurnRecord[]>([]);
  const [r1VerifiedSkills, setR1VerifiedSkills] = useState<string[]>([]);
  const [r2ConfirmedSkills, setR2ConfirmedSkills] = useState<string[]>([]);
  const [learningTopicsCount, setLearningTopicsCount] = useState<number>(0);
  const [pastBackendSessions, setPastBackendSessions] = useState<Array<{ session_id: string; role_slug: string; interview_type: string; overall_score: number; feedback_summary: string; created_at: string }>>([]);

  const learnerUserId = state.user.email || state.user.id || 'demo-learner';

  // Hydrate Unified Profile (Verified R1 vs Unverified R2), Interview History & ?jobId=... Context
  useEffect(() => {
    if (roundParam && ['WARM_UP', 'ROLE_TECHNICAL', 'BEHAVIORAL_STAR', 'LIVE_CODING_CASE'].includes(roundParam)) {
      setRoundType(roundParam);
    }
    fetch(`/api/profile/unified?user_id=${encodeURIComponent(learnerUserId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((u) => {
        if (u?.r1?.verified_skills) setR1VerifiedSkills(u.r1.verified_skills);
        if (Array.isArray(u?.r2?.learner_confirmed_skills)) {
          setR2ConfirmedSkills(u.r2.learner_confirmed_skills.map((s: any) => s.canonical_name));
        }
        if (typeof u?.learning_hub?.completed_count === 'number') {
          setLearningTopicsCount(u.learning_hub.completed_count);
        }
      })
      .catch(() => {});
    fetch(`/api/interview/session?user_id=${encodeURIComponent(learnerUserId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.sessions)) setPastBackendSessions(d.sessions);
      })
      .catch(() => {});
    const activeDoc = ResumeStore.getActiveVersion();
    let storedText = '';
    if (typeof window !== 'undefined') {
      storedText = localStorage.getItem('l2h_verified_resume_text') || '';
    }
    const resolvedResume = activeDoc?.rawText || storedText;
    if (resolvedResume) {
      setResumeText(resolvedResume);
    } else if (currentRole) {
      setResumeText(
        `${state.user.name || 'Candidate'}\nTarget: ${currentRole.title}\nSkills: ${currentRole.codingLanguages.join(', ')}, ${currentRole.requiredSkills.map((s) => s.name).join(', ')}\n- Built production-aligned workflows improving turnaround reliability by 25%.`
      );
    }

    if (jobIdParam) {
      const opp = getOpportunityById(jobIdParam);
      if (opp) {
        setPreloadedJobTitle(`${opp.title} @ ${opp.companyName}`);
        setJobDescription(
          `${opp.title} at ${opp.companyName} (${opp.location})\nRequired Skills: ${opp.requiredSkills.join(', ')}\n${opp.description}`
        );
      }
    }
  }, [jobIdParam, roleSlug, currentRole, state.user.name]);

  // Live session timer during Step 3
  useEffect(() => {
    if (wizardStep !== 3) return;
    const timer = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [wizardStep]);

  const resumeHighlights = useMemo(() => extractResumeHighlights(resumeText), [resumeText]);
  const isAtsVerified =
    state.resume.status === 'READY' && (state.resume.compatibilityScore || 0) >= 75;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleLaunchRoom = () => {
    const qSet = generateRemastoInterviewSet(
      roleSlug,
      roundType,
      difficulty,
      resumeText,
      jobDescription
    );
    const unverifiedClaims = r2ConfirmedSkills.filter(
      (sk) => !r1VerifiedSkills.some((v) => v.toLowerCase().includes(sk.toLowerCase()))
    );
    if (unverifiedClaims.length > 0) {
      qSet.push({
        id: 'remasto-r2-gap-probe',
        stage: roundType === 'BEHAVIORAL_STAR' ? 'BEHAVIORAL' : 'TECHNICAL',
        questionText: `Your profile lists ${unverifiedClaims[0]} without an R1 coding verification badge yet. Walk through a real debugging or implementation decision you made with ${unverifiedClaims[0]}.`,
        expectedConcepts: ['Problem context', 'Design choice', 'Verification / testing', 'Edge cases'],
        claimSource: `Connected R2 Skill Gap Probe (${unverifiedClaims[0]})`,
        sampleImprovedAnswer: `Describe the concrete problem, why you chose the approach in ${unverifiedClaims[0]}, how you wrote tests for edge cases, and what measurable improvement resulted.`,
      });
    }
    if (focusParam === 'aptitude' || focusParam === 'logical') {
      qSet.unshift({
        id: `remasto-${focusParam}-probe`,
        stage: 'SYSTEM_DESIGN',
        questionText:
          focusParam === 'aptitude'
            ? 'An API processes 240 requests/sec across 4 workers with 25ms avg DB query time. If traffic triples, where does queueing occur first and how do you estimate required capacity?'
            : 'A production job matcher returns empty matches only for users who uploaded DOCX files with uppercase skill tags. Walk through your step-by-step root-cause isolation.',
        expectedConcepts: ['Structured breakdown', 'Bottleneck / root cause', 'Verification step'],
        claimSource: `${focusParam === 'aptitude' ? 'Quantitative Aptitude' : 'Logical Reasoning'} Round`,
        sampleImprovedAnswer:
          'State assumptions clearly, isolate each pipeline stage (parsing -> normalization -> matching), quantify limits, and verify with a minimal reproducible test.',
      });
    }
    setQuestions(qSet);
    setCurrentIdx(0);
    setCandidateResponse('');
    setCompletedTurns([]);
    setHasInjectedFollowUp(false);
    setElapsedSeconds(0);
    setValidationError(null);
    setWizardStep(3);
  };

  const speakPrompt = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.98;
      window.speechSynthesis.speak(utter);
    }
  };

  const currentQuestion = questions[currentIdx];

  const handleSubmitTurn = async () => {
    const trimmed = candidateResponse.trim();
    if (trimmed.length < 10) {
      setValidationError('Please enter or speak a response of at least 10 characters.');
      return;
    }
    if (isVoiceActive) {
      setValidationError('Stop microphone recording before submitting your answer.');
      return;
    }
    if (!currentQuestion) return;

    setValidationError(null);
    const turnScore = evaluateRemastoTurn(currentQuestion, trimmed, resumeText);

    const nextTurns = [
      ...completedTurns,
      { question: currentQuestion, answer: trimmed, evaluation: turnScore },
    ];
    setCompletedTurns(nextTurns);

    // Inject adaptive dynamic follow-up if answering primary question cleanly
    let workingQuestions = [...questions];
    if (!hasInjectedFollowUp && currentIdx === 0 && trimmed.length > 25) {
      const fuBase = generateContextualFollowUp(currentQuestion, trimmed);
      const fuItem: RemastoQuestionItem = {
        ...fuBase,
        claimSource: 'Adaptive Follow-Up Probe',
        sampleImprovedAnswer: `To handle that reliably at scale, enforce explicit SLA telemetry alerts, bounded idempotency retries, and clear failure isolation boundaries.`,
      };
      workingQuestions.splice(currentIdx + 1, 0, fuItem);
      setQuestions(workingQuestions);
      setHasInjectedFollowUp(true);
    }

    setCandidateResponse('');

    if (currentIdx < workingQuestions.length - 1) {
      setCurrentIdx(currentIdx + 1);
      return;
    }

    // Completed full round -> compute overall scorecard & save
    const avgOverall = Math.round(
      nextTurns.reduce((sum, t) => sum + t.evaluation.overallScore, 0) / nextTurns.length
    );

    const strengths = nextTurns
      .filter((t) => t.evaluation.overallScore >= 70)
      .map((t) => `Strong response on ${t.question.claimSource || t.question.stage}`)
      .slice(0, 3);
    const improvements = nextTurns
      .filter((t) => t.evaluation.overallScore < 70)
      .map((t) => t.evaluation.feedbackText)
      .slice(0, 3);

    InterviewHistoryStore.add({
      roleSlug,
      sessionType: roundType,
      overallScore: avgOverall,
      strengths: strengths.length > 0 ? strengths : ['Completed structured interview round'],
      improvements: improvements.length > 0 ? improvements : ['Add concrete metrics and edge-case tests per STAR outcome'],
      responsesCount: nextTurns.length,
    });

    updateState((prev) => ({
      ...prev,
      interviewScore: avgOverall,
      stage: prev.resume.status === 'READY' ? 'OPPORTUNITY_READY' : prev.stage,
    }));

    try {
      await fetch('/api/interview/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate',
          user_id: learnerUserId,
          role_slug: roleSlug,
          interview_type: roundType,
          stage_level: difficulty,
          answers: nextTurns.map((t) => ({
            question_id: t.question.id,
            prompt: t.question.questionText,
            answer_text: t.answer,
          })),
        }),
      });
    } catch {}

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('interview_sessions').insert({
          user_id: user.id,
          target_role_id: getRoleUuid(roleSlug),
          session_type: roundType,
          level: difficulty === 'BEGINNER' ? 'L1' : difficulty === 'ADVANCED' ? 'L4' : 'L3',
          status: 'COMPLETED',
          completed_at: new Date().toISOString(),
        });
      }
    } catch {
      // Best-effort remote telemetry persistence
    }

    setWizardStep(4);
  };

  // Aggregate Step 4 Scorecard Averages
  const summaryAverages = useMemo(() => {
    if (completedTurns.length === 0) {
      return { confidence: 0, star: 0, relevance: 0, clarity: 0, overall: 0 };
    }
    const len = completedTurns.length;
    const confidence = Math.round(
      completedTurns.reduce((a, b) => a + b.evaluation.confidenceFluency, 0) / len
    );
    const star = Math.round(
      completedTurns.reduce((a, b) => a + b.evaluation.starStructure, 0) / len
    );
    const relevance = Math.round(
      completedTurns.reduce((a, b) => a + b.evaluation.domainResumeRelevance, 0) / len
    );
    const clarity = Math.round(
      completedTurns.reduce((a, b) => a + b.evaluation.communicationClarity, 0) / len
    );
    const overall = Math.round((confidence + star + relevance + clarity) / 4);
    return { confidence, star, relevance, clarity, overall };
  }, [completedTurns]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in">
      {/* Header & 4-Step Indicator */}
      <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href={ROUTES.app.interview.home}
              className="text-xs font-bold uppercase text-[#475569] hover:text-[#4F46E5] flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Interview Hub
            </Link>
            <span className="text-slate-300">|</span>
            <Badge variant="yellow">Step {wizardStep} of 4</Badge>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#1E293B]">
            Interview Simulator
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
            Goal: <strong className="text-[#1E293B]">{currentRole?.title || roleSlug}</strong>
            {preloadedJobTitle ? ` • Prepped for ${preloadedJobTitle}` : ''} &bull; Deterministic Role &amp; STAR Rubric Engine
          </p>
          <p className="text-[11px] text-[#475569] mt-1">
            Connected Context: <strong>{r1VerifiedSkills.length} R1 Verified</strong> &bull;{' '}
            <strong>{r2ConfirmedSkills.length} R2 Confirmed</strong> &bull;{' '}
            <strong>{learningTopicsCount} Learning Hub Topics</strong> &bull;{' '}
            <strong>{pastBackendSessions.length} Past Sessions</strong>
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            '1. Resume & JD',
            '2. Round & Tier',
            '3. Live Room',
            '4. Scorecard',
          ].map((lbl, idx) => {
            const num = idx + 1;
            const active = wizardStep === num;
            const done = wizardStep > num;
            return (
              <span
                key={lbl}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  active
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : done
                    ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                    : 'bg-white text-[#475569] border-slate-200'
                }`}
              >
                {lbl}
              </span>
            );
          })}
        </div>
      </div>

      {/* STEP 1: Resume & Role Ingestion */}
      {wizardStep === 1 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                Step 1 &bull; Resume &amp; Role Context Ingestion
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
                Questions automatically probe real claims in your CV and target role requirements.
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                isAtsVerified
                  ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                  : 'bg-[#FEF3C7] text-[#1E293B] border-amber-200'
              }`}
            >
              {isAtsVerified
                ? `ATS Verified CV Loaded (${state.resume.compatibilityScore}/100)`
                : 'Using Active Profile / Draft CV'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                Candidate Resume Context
              </label>
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                rows={8}
                className="w-full p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] text-xs font-mono text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                placeholder="Your verified resume highlights load here automatically..."
              />
              {resumeHighlights.bullets.length > 0 && (
                <p className="text-[11px] text-[#16A34A] font-semibold">
                  &#10003; Extracted {resumeHighlights.bullets.length} CV claims for tailored probing.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                Optional Target Job Description
              </label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={8}
                className="w-full p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] text-xs text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                placeholder="Paste a specific company Job Description (or launch via Application Tracker to pre-fill)..."
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <Link
              href={ROUTES.app.resume.home}
              className="text-xs font-bold text-[#4F46E5] hover:underline flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5" /> Update CV in ATS Studio
            </Link>
            <Button
              type="button"
              variant="accent"
              onClick={() => setWizardStep(2)}
              className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold"
            >
              Configure Round &amp; Difficulty <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 2: Round & Difficulty Configuration */}
      {wizardStep === 2 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
              Step 2 &bull; Select Interview Round &amp; Difficulty
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              Choose which round to simulate and calibrate rigor to Beginner, Intermediate, or Advanced.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ROUND_OPTIONS.map((rnd) => {
              const selected = roundType === rnd.id;
              return (
                <button
                  key={rnd.id}
                  type="button"
                  onClick={() => setRoundType(rnd.id)}
                  className={`text-left p-4 rounded-2xl border-2 transition-all space-y-1 ${
                    selected
                      ? 'border-[#4F46E5] bg-[#EEF2FF]'
                      : 'border-slate-200 bg-white hover:border-[#4F46E5]/40'
                  }`}
                >
                  <div className="font-display text-base font-bold uppercase text-[#1E293B]">
                    {rnd.label}
                  </div>
                  <p className="text-xs text-[#475569]">{rnd.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1E293B]">
              Interview Rigor Tier
            </label>
            <div className="grid grid-cols-3 gap-3">
              {DIFFICULTY_OPTIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`py-3 px-4 rounded-2xl border-2 text-xs font-bold uppercase transition-all ${
                    difficulty === d.id
                      ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                      : 'border-slate-200 bg-white text-[#475569]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <Button type="button" variant="outline" onClick={() => setWizardStep(1)} className="rounded-xl">
              &larr; Back
            </Button>
            <Button
              type="button"
              variant="accent"
              onClick={handleLaunchRoom}
              className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold"
            >
              <Play className="w-4 h-4 mr-1.5" /> Enter Live AI Room &rarr;
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: Live Adaptive AI Interview Room (Split-Pane) */}
      {wizardStep === 3 && currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Pane: AI Interviewer Stage */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#FEF3C7] text-[#1E293B]">
                <Clock className="w-3.5 h-3.5" />
                {formatTimer(elapsedSeconds)}
              </span>
            </div>

            {currentQuestion.claimSource && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#475569]">
                <strong className="text-[#1E293B]">Grounded Context:</strong> {currentQuestion.claimSource}
              </div>
            )}

            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                AI Interviewer Prompt
              </div>
              <p className="text-base font-semibold text-[#1E293B] leading-relaxed">
                {currentQuestion.questionText}
              </p>
            </div>

            <button
              type="button"
              onClick={() => speakPrompt(currentQuestion.questionText)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#1E293B] hover:border-[#4F46E5] hover:text-[#4F46E5]"
            >
              <Volume2 className="w-4 h-4" />
              Play Audio Prompt
            </button>
          </div>

          {/* Right Pane: Voice Mic & Text Response Input */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase text-[#1E293B] flex items-center gap-2">
                <Mic className="w-4 h-4 text-[#4F46E5]" /> Your Answer (Voice or Text)
              </h2>
              <span className="text-xs font-semibold text-[#475569]">
                {candidateResponse.trim().split(/\s+/).filter(Boolean).length} words
              </span>
            </div>

            <InterviewVoiceInput
              currentText={candidateResponse}
              onTranscriptChange={(text: string) => setCandidateResponse(text)}
              onVoiceStateChange={(rec: boolean) => setIsVoiceActive(rec)}
            />

            <textarea
              value={candidateResponse}
              onChange={(e) => setCandidateResponse(e.target.value)}
              rows={7}
              placeholder="Speak into the mic above or type your structured STAR / technical response here..."
              className="w-full p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
            />

            {validationError && (
              <p className="text-xs font-bold text-[#DC2626]">{validationError}</p>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="text-xs text-[#475569]">
                Adaptive engine listens for specific trade-offs and triggers live follow-up probes.
              </span>
              <Button
                type="button"
                variant="accent"
                onClick={handleSubmitTurn}
                className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold shrink-0"
              >
                <Send className="w-4 h-4 mr-1.5" />
                {currentIdx === questions.length - 1 ? 'Finish & Score →' : 'Submit Answer →'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: Instant AI Evaluation Report */}
      {wizardStep === 4 && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <Badge variant="yellow" className="mb-2">
                  Instant AI Evaluation Report
                </Badge>
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#1E293B]">
                  Performance Scorecard
                </h2>
                <p className="text-xs sm:text-sm text-[#475569] mt-1">
                  Completed {completedTurns.length} adaptive turns in {formatTimer(elapsedSeconds)}.
                </p>
              </div>
              <div className="px-5 py-3 rounded-2xl bg-[#EEF2FF] border border-[#4F46E5] text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                  Overall Score
                </div>
                <div className="font-display text-3xl font-bold text-[#1E293B]">
                  {summaryAverages.overall}%
                </div>
              </div>
            </div>

            {/* 4 Exact Remasto Dimensions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Confidence & Fluency', score: summaryAverages.confidence },
                { label: 'Answer Structure (STAR)', score: summaryAverages.star },
                { label: 'Domain & Resume Relevance', score: summaryAverages.relevance },
                { label: 'Communication Clarity', score: summaryAverages.clarity },
              ].map((dim) => (
                <div
                  key={dim.label}
                  className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1.5"
                >
                  <div className="text-xs font-bold text-[#475569]">{dim.label}</div>
                  <div className="font-display text-2xl font-bold text-[#1E293B]">
                    {dim.score}%
                  </div>
                </div>
              ))}
            </div>

            {/* Question-by-Question Improved Answers */}
            <div className="space-y-4">
              <h3 className="font-display text-lg font-bold uppercase text-[#1E293B]">
                Question-by-Question Review &amp; Sample Improved Answers
              </h3>
              {completedTurns.map((rec, i) => (
                <div
                  key={rec.question.id}
                  className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase text-[#4F46E5]">
                      Turn {i + 1} &bull; Score {rec.evaluation.overallScore}%
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#1E293B]">
                      {rec.question.stage}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#1E293B]">{rec.question.questionText}</p>
                  <div className="p-3 rounded-xl bg-slate-50 text-xs text-[#475569]">
                    <strong className="text-[#1E293B]">Your Response:</strong> {rec.answer}
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#1E293B] space-y-1">
                    <div className="font-bold text-[#16A34A] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Sample Improved Answer
                    </div>
                    <p>{rec.evaluation.sampleImprovedAnswer}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#475569]">
                Verified Coding Skills: <strong>{r1VerifiedSkills.join(', ') || 'None yet (resume claims remain unverified until challenge-tested)'}</strong> &bull; Saved Interview Sessions: <strong>{pastBackendSessions.length + 1}</strong>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setWizardStep(2)}
                  className="rounded-xl"
                >
                  <RotateCcw className="w-4 h-4 mr-1.5" /> Practice Another Round
                </Button>
                <Link href={ROUTES.app.opportunities.jobs}>
                  <Button variant="accent" className="rounded-xl bg-[#4F46E5] text-white font-bold">
                    <CheckCircle2 className="w-4 h-4 mr-1.5" /> Apply to Matched Jobs &rarr;
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MockInterviewPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-[#475569]">
          Loading Adaptive Interview Simulator...
        </div>
      }
    >
      <MockInterviewInner />
    </Suspense>
  );
}
