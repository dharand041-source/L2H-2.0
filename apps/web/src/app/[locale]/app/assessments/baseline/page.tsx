'use client';

import { Link, useRouter } from '@/i18n/navigation';
import React, { useState, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';

import {
  Clock,
  ShieldCheck,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Terminal,
  HelpCircle,
  Sparkles,
  BookOpen,
  Compass,
  Award,
  Layers,
  Info
} from 'lucide-react';
import {
  generateAssessmentBlueprint,
  buildAssessmentSession,
  evaluateAssessmentSession,
  calculateInitialEntryLevel,
  adaptDifficulty,
  AssessmentQuestion,
  UserHistoryRecord,
  CandidateEntryLevel,
  CalibrationAnswers,
  AssessmentDifficulty
} from '@/lib/assessment';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

type AssessmentFlowStage = 'ROLE_INTRO' | 'CALIBRATION' | 'ASSESSMENT';

export default function BaselineAssessmentRunnerPage() {
  const router = useRouter();
  const { state, recordAssessmentCompletion } = useCandidateState();
  const tAssess = useTranslations('Assessments');
  const tCommon = useTranslations('Common');
  const roleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(roleSlug);

  // Flow Stage: INTRO -> CALIBRATION -> ASSESSMENT
  const [flowStage, setFlowStage] = useState<AssessmentFlowStage>('ROLE_INTRO');

  // Calibration State
  const [calibrationAnswers, setCalibrationAnswers] = useState<CalibrationAnswers>({
    priorStudy: 'none',
    learningDuration: 'not_yet',
    builtProjects: false,
    workedProfessionally: false,
    techComfort: 'beginner',
  });

  const [calibratedEntryLevel, setCalibratedEntryLevel] = useState<CandidateEntryLevel>('BEGINNER');
  const [selectedTier, setSelectedTier] = useState<CandidateEntryLevel | null>(null);

  // Load saved calibration state and reset local session UI cleanly whenever target role changes
  useEffect(() => {
    setCurrentIndex(0);
    setSelectedAnswers({});
    setRevealedExplanation(null);
    try {
      const savedLevel = sessionStorage.getItem(`l2h_calibrated_level_${roleSlug}`) as CandidateEntryLevel;
      if (savedLevel && ['BEGINNER', 'AMATEUR', 'PROFESSIONAL'].includes(savedLevel)) {
        setCalibratedEntryLevel(savedLevel);
        setFlowStage('ASSESSMENT');
      } else {
        setFlowStage('ROLE_INTRO');
      }
    } catch {
      setFlowStage('ROLE_INTRO');
    }
  }, [roleSlug]);

  // Build dynamic blueprint and session dynamically for the current career role and entry level
  const testQuestions = useMemo(() => {
    const blueprint = generateAssessmentBlueprint(roleSlug, 'BASELINE', 'MEDIUM', calibratedEntryLevel);
    const existingHistory: UserHistoryRecord[] = (state.seenQuestionIds || []).map((id) => ({
      questionId: id,
      normalizedHash: id,
      questionFamily: 'PREV',
      variantGroupId: 'PREV_GRP',
      seenAt: new Date().toISOString(),
      answeredCorrectly: true,
      timeTakenSeconds: 45,
    }));
    return buildAssessmentSession(blueprint, existingHistory, calibratedEntryLevel);
  }, [roleSlug, state.seenQuestionIds, calibratedEntryLevel]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [revealedExplanation, setRevealedExplanation] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(1500); // 25 mins
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Difficulty tracking for micro-adaptation
  const [correctStreak, setCorrectStreak] = useState(0);
  const [incorrectStreak, setIncorrectStreak] = useState(0);
  const [currentDiff, setCurrentDiff] = useState<AssessmentDifficulty>('L1');

  // Hydrate answers from sessionStorage to survive page refresh
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(`l2h_baseline_answers_${roleSlug}`);
      if (stored) {
        setSelectedAnswers(JSON.parse(stored));
      } else {
        setSelectedAnswers({});
      }
      const storedIdx = sessionStorage.getItem(`l2h_baseline_idx_${roleSlug}`);
      if (storedIdx) {
        const parsedIdx = parseInt(storedIdx, 10);
        if (!isNaN(parsedIdx) && parsedIdx >= 0) {
          setCurrentIndex(parsedIdx);
        } else {
          setCurrentIndex(0);
        }
      } else {
        setCurrentIndex(0);
      }
    } catch {}
  }, [roleSlug]);

  // Timer countdown
  useEffect(() => {
    if (flowStage !== 'ASSESSMENT') return;
    const timer = setInterval(() => {
      setTimeRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [flowStage]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const currentQ = testQuestions[currentIndex] || testQuestions[0];
  const totalQuestions = testQuestions.length;

  const handleStartCalibration = () => {
    if (!selectedTier) return;
    setCalibratedEntryLevel(selectedTier);
    setCurrentIndex(0);
    setSelectedAnswers({});
    try {
      sessionStorage.removeItem(`l2h_baseline_answers_${roleSlug}`);
      sessionStorage.removeItem(`l2h_baseline_idx_${roleSlug}`);
      sessionStorage.setItem(`l2h_calibrated_level_${roleSlug}`, selectedTier);
    } catch {}
    setFlowStage('ASSESSMENT');
  };

  const handleCompleteCalibration = () => {
    const { entryLevel } = calculateInitialEntryLevel(calibrationAnswers);
    setCalibratedEntryLevel(entryLevel);
    try {
      sessionStorage.setItem(`l2h_calibrated_level_${roleSlug}`, entryLevel);
    } catch {}
    setFlowStage('ASSESSMENT');
  };

  const handleSelectOption = (option: string) => {
    if (isSaving || isSubmitting) return;

    setSelectedAnswers((prev) => {
      const next = {
        ...prev,
        [currentQ.id]: option,
      };
      try {
        sessionStorage.setItem(`l2h_baseline_answers_${roleSlug}`, JSON.stringify(next));
      } catch {}
      return next;
    });

    // Beginner education mode: show concept explanation after answer selection
    if (calibratedEntryLevel === 'BEGINNER' && currentQ.explanation) {
      setRevealedExplanation(currentQ.explanation);
    }
  };

  const handleNext = async () => {
    const currentAnswer = selectedAnswers[currentQ.id];
    if (!currentAnswer || isSaving || isSubmitting) return;

    setIsSaving(true);

    // Update streak tracking for micro-adaptation
    const isCorrect = currentAnswer === currentQ.correctAnswer;
    if (isCorrect) {
      const nextCorrect = correctStreak + 1;
      setCorrectStreak(nextCorrect);
      setIncorrectStreak(0);
      setCurrentDiff(adaptDifficulty(currentQ.difficulty, nextCorrect, 0));
    } else {
      const nextIncorrect = incorrectStreak + 1;
      setIncorrectStreak(nextIncorrect);
      setCorrectStreak(0);
      setCurrentDiff(adaptDifficulty(currentQ.difficulty, 0, nextIncorrect));
    }

    try {
      sessionStorage.setItem(`l2h_baseline_answers_${roleSlug}`, JSON.stringify(selectedAnswers));
      sessionStorage.setItem(`l2h_baseline_idx_${roleSlug}`, String(currentIndex + 1));
    } catch {}

    await new Promise((r) => setTimeout(r, 150));

    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
      setRevealedExplanation(null);
    }
    setIsSaving(false);
  };

  const handlePrev = () => {
    if (isSaving || isSubmitting) return;
    if (currentIndex > 0) {
      setCurrentIndex((prev) => {
        const next = prev - 1;
        try {
          sessionStorage.setItem(`l2h_baseline_idx_${roleSlug}`, String(next));
        } catch {}
        return next;
      });
      setRevealedExplanation(null);
    }
  };

  const handleSubmitAssessment = async () => {
    const currentAnswer = selectedAnswers[currentQ.id];
    if (!currentAnswer || isSubmitting || isSaving) return;

    setIsSubmitting(true);

    try {
      // Evaluate dynamically using the adaptive evaluation engine
      const evalResult = evaluateAssessmentSession(
        testQuestions,
        selectedAnswers,
        roleSlug,
        calibratedEntryLevel
      );

      // Prepare seen questions for anti-repetition registry
      const seenQuestionsPayload = testQuestions.map((q) => ({
        questionId: q.id,
        normalizedHash: q.normalizedHash,
        questionFamily: q.questionFamily,
        variantGroupId: q.variantGroupId,
        correct: selectedAnswers[q.id] === q.correctAnswer,
        score: selectedAnswers[q.id] === q.correctAnswer ? 100 : 0,
      }));

      // Commit results to state store and Supabase persistence
      await recordAssessmentCompletion(evalResult.score, {
        entryLevel: calibratedEntryLevel,
        calibratedLevel: evalResult.demonstratedLevel || 'L1',
        questions: testQuestions.map((q) => ({ id: q.id, prompt: q.questionText || q.prompt || '' })),
        answers: selectedAnswers,
        calibratedSkills: evalResult.skillBreakdown.map((sb) => ({
          skillName: sb.skillName,
          calibratedLevel: sb.level,
          score: sb.score,
          confidence: 0.85,
        })),
        seenQuestions: seenQuestionsPayload,
      });

      // Clear session persistence upon successful completion
      try {
        sessionStorage.removeItem(`l2h_baseline_answers_${roleSlug}`);
        sessionStorage.removeItem(`l2h_baseline_idx_${roleSlug}`);
      } catch {}

      setTimeout(() => {
        router.push(ROUTES.app.assessments.results('baseline'));
      }, 400);
    } catch (err) {
      console.error('Failed to submit assessment:', err);
      setIsSubmitting(false);
    }
  };

  // =========================================================================
  // VIEW 1: MINIMALIZED DIAGNOSTIC INTRO + MANDATORY TIER GATE
  // =========================================================================
  if (flowStage === 'ROLE_INTRO') {
    const tierOptions: Array<{
      id: CandidateEntryLevel;
      label: string;
      difficultyLabel: string;
      desc: string;
    }> = [
      {
        id: 'BEGINNER',
        label: tAssess('tierBeginnerLabel'),
        difficultyLabel: tAssess('tierBeginnerDiff'),
        desc: tAssess('tierBeginnerDesc'),
      },
      {
        id: 'AMATEUR',
        label: tAssess('tierAmateurLabel'),
        difficultyLabel: tAssess('tierAmateurDiff'),
        desc: tAssess('tierAmateurDesc'),
      },
      {
        id: 'PROFESSIONAL',
        label: tAssess('tierProLabel'),
        difficultyLabel: tAssess('tierProDiff'),
        desc: tAssess('tierProDesc'),
      },
    ];

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          {/* Single Pill + Role Title + 1-Line Tagline */}
          <div className="space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#4F46E5] text-white">
              {tAssess('adaptiveDiagnosticPill')}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-[#1E293B] pt-1">
              {currentRole?.title || 'Full-Stack Web Developer'}
            </h1>
            <p className="text-sm text-[#475569]">
              {currentRole?.shortDesc || 'Calibrated technical and applied role diagnostic.'}
            </p>
          </div>

          {/* 3-4 Clean Core Skill Pills Without (L3)/(L4) Clutter */}
          <div className="flex flex-wrap gap-2">
            {(currentRole?.requiredSkills || []).slice(0, 4).map((s) => (
              <span
                key={s.name}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1E293B] text-white"
              >
                {s.name}
              </span>
            ))}
          </div>

          {/* Subtle Muted Line */}
          <p className="text-xs sm:text-sm text-[#475569]">
            {tAssess('adaptsNoExpNotice')}
          </p>

          {/* Mandatory Pre-Assessment Level Selector */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                {tAssess('selectLevelRequired')}
              </h2>
              {selectedTier && (
                <span className="text-xs font-semibold text-[#16A34A]">
                  {tAssess('levelSelectedHint')}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {tierOptions.map((tier) => {
                const isSelected = selectedTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTier(tier.id)}
                    className={`text-left p-4 rounded-2xl border-2 transition-all space-y-1.5 ${
                      isSelected
                        ? 'border-[#4F46E5] bg-[#EEF2FF]'
                        : 'border-slate-200 bg-white hover:border-[#4F46E5]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold uppercase text-[#1E293B]">
                        {tier.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#1E293B]">
                        {tier.difficultyLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {tier.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Single Inline Stat Strip */}
          <div className="text-xs font-semibold text-[#475569] py-2 border-y border-slate-100 flex flex-wrap items-center gap-3">
            <span>{tAssess('statMins')}</span>
            <span>&bull;</span>
            <span>{tAssess('statLadder')}</span>
            <span>&bull;</span>
            <span>{tAssess('statCalibrated')}</span>
          </div>

          {/* Concise Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <Link href={ROUTES.app.career.goals}>
              <Button variant="outline" size="md" className="rounded-xl w-full sm:w-auto">
                {tAssess('changeRoleBtn')}
              </Button>
            </Link>
            <Button
              variant="accent"
              size="lg"
              disabled={!selectedTier}
              onClick={handleStartCalibration}
              className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white disabled:opacity-50"
            >
              {tAssess('startAssessment')} &rarr;
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: SELF-REPORTED CAREER CALIBRATION (Step 3)
  // =========================================================================
  if (flowStage === 'CALIBRATION') {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="editorial-badge bg-brand-rose text-white text-[10px]">
                {tAssess('calStageBadge')}
              </span>
              <span className="text-xs font-mono text-brand-ink/60 font-bold uppercase">
                {tAssess('calZeroPenalty')}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-brand-ink">
              {tAssess('calHeading')}
            </h1>
            <p className="text-xs sm:text-sm text-brand-ink/80 mt-1">
              {tAssess('calSubtitle')}
            </p>
          </div>

          <div className="space-y-5 pt-2">
            {/* Question 1 */}
            <div className="space-y-2 p-4 border border-brand-ink/20 bg-brand-cream/60">
              <label className="text-xs font-bold text-brand-ink uppercase block">
                {tAssess('calQ1')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { value: 'none', label: tAssess('calQ1None') },
                  { value: 'basics', label: tAssess('calQ1Basics') },
                  { value: 'projects', label: tAssess('calQ1Projects') },
                  { value: 'professional', label: tAssess('calQ1Pro') },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCalibrationAnswers((p) => ({ ...p, priorStudy: opt.value as any }))}
                    className={`p-3 text-left border text-xs font-medium transition-all ${
                      calibrationAnswers.priorStudy === opt.value
                        ? 'bg-brand-orange text-white border-brand-ink font-bold shadow-sm'
                        : 'bg-brand-paper text-brand-ink border-brand-ink/40 hover:border-brand-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Question 2 */}
            <div className="space-y-2 p-4 border border-brand-ink/20 bg-brand-cream/60">
              <label className="text-xs font-bold text-brand-ink uppercase block">
                {tAssess('calQ2')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { value: 'not_yet', label: tAssess('calQ2NotYet') },
                  { value: 'under_3_months', label: tAssess('calQ2Under3m') },
                  { value: '3_to_12_months', label: tAssess('calQ2_3to12m') },
                  { value: 'over_1_year', label: tAssess('calQ2Over1y') },
                  { value: 'professional', label: tAssess('calQ2Pro') },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCalibrationAnswers((p) => ({ ...p, learningDuration: opt.value as any }))}
                    className={`p-2.5 text-left border text-xs font-medium transition-all ${
                      calibrationAnswers.learningDuration === opt.value
                        ? 'bg-brand-orange text-white border-brand-ink font-bold shadow-sm'
                        : 'bg-brand-paper text-brand-ink border-brand-ink/40 hover:border-brand-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Question 3 & 4 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 p-4 border border-brand-ink/20 bg-brand-cream/60">
                <label className="text-xs font-bold text-brand-ink uppercase block">
                  {tAssess('calQ3')}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCalibrationAnswers((p) => ({ ...p, builtProjects: true }))}
                    className={`flex-1 p-2.5 text-center border text-xs font-medium ${
                      calibrationAnswers.builtProjects
                        ? 'bg-brand-orange text-white border-brand-ink font-bold'
                        : 'bg-brand-paper text-brand-ink border-brand-ink/40'
                    }`}
                  >
                    {tAssess('yesLabel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalibrationAnswers((p) => ({ ...p, builtProjects: false }))}
                    className={`flex-1 p-2.5 text-center border text-xs font-medium ${
                      !calibrationAnswers.builtProjects
                        ? 'bg-brand-orange text-white border-brand-ink font-bold'
                        : 'bg-brand-paper text-brand-ink border-brand-ink/40'
                    }`}
                  >
                    {tAssess('noLabel')}
                  </button>
                </div>
              </div>

              <div className="space-y-2 p-4 border border-brand-ink/20 bg-brand-cream/60">
                <label className="text-xs font-bold text-brand-ink uppercase block">
                  {tAssess('calQ4')}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCalibrationAnswers((p) => ({ ...p, workedProfessionally: true }))}
                    className={`flex-1 p-2.5 text-center border text-xs font-medium ${
                      calibrationAnswers.workedProfessionally
                        ? 'bg-brand-orange text-white border-brand-ink font-bold'
                        : 'bg-brand-paper text-brand-ink border-brand-ink/40'
                    }`}
                  >
                    {tAssess('yesLabel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalibrationAnswers((p) => ({ ...p, workedProfessionally: false }))}
                    className={`flex-1 p-2.5 text-center border text-xs font-medium ${
                      !calibrationAnswers.workedProfessionally
                        ? 'bg-brand-orange text-white border-brand-ink font-bold'
                        : 'bg-brand-paper text-brand-ink border-brand-ink/40'
                    }`}
                  >
                    {tAssess('noLabel')}
                  </button>
                </div>
              </div>
            </div>

            {/* Question 5 */}
            <div className="space-y-2 p-4 border border-brand-ink/20 bg-brand-cream/60">
              <label className="text-xs font-bold text-brand-ink uppercase block">
                {tAssess('calQ5')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { value: 'very_new', label: tAssess('calQ5VeryNew') },
                  { value: 'beginner', label: tAssess('calQ5Beginner') },
                  { value: 'comfortable', label: tAssess('calQ5Comfortable') },
                  { value: 'advanced', label: tAssess('calQ5Advanced') },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCalibrationAnswers((p) => ({ ...p, techComfort: opt.value as any }))}
                    className={`p-2.5 text-center border text-xs font-medium transition-all ${
                      calibrationAnswers.techComfort === opt.value
                        ? 'bg-brand-orange text-white border-brand-ink font-bold shadow-sm'
                        : 'bg-brand-paper text-brand-ink border-brand-ink/40 hover:border-brand-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-brand-ink/10">
            <Button variant="outline" size="md" onClick={() => setFlowStage('ROLE_INTRO')}>
              &larr; {tCommon('back')}
            </Button>
            <Button variant="primary" size="lg" onClick={handleCompleteCalibration}>
              {tAssess('startCalibratedBtn')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: ADAPTIVE QUESTION RUNNER (Steps 13, 50, 72)
  // =========================================================================
  if (!currentQ) {
    return (
      <div className="py-20 text-center space-y-4">
        <h2 className="font-display text-2xl uppercase">{tAssess('noQuestionsLoaded')}</h2>
        <Button variant="primary" onClick={() => setFlowStage('ROLE_INTRO')}>
          {tAssess('resetCalibration')}
        </Button>
      </div>
    );
  }

  const isLastQuestion = currentIndex === totalQuestions - 1;
  const answeredCount = Object.keys(selectedAnswers).length;
  const currentAnswer = selectedAnswers[currentQ.id];
  const hasAnsweredCurrent = Boolean(currentAnswer && currentAnswer.trim().length > 0);

  // Friendly challenge label (avoid intimidating novices)
  const challengeLabel =
    currentQ.difficulty === 'L0' || currentQ.difficulty === 'L1'
      ? 'FOUNDATION'
      : currentQ.difficulty === 'L2' || currentQ.difficulty === 'L3'
      ? 'APPLIED'
      : 'ADVANCED';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Assessment Top Bar */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-4 shadow-editorial flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/60">
              {currentRole?.title || 'Full-Stack Developer'}
            </span>
            <Badge variant="yellow" className="text-[10px]">
              {tAssess('calibrationTag', { level: calibratedEntryLevel })}
            </Badge>
          </div>
          <h1 className="font-display text-xl font-bold uppercase text-brand-ink">
            {tAssess('questionOf', { current: currentIndex + 1, total: totalQuestions })}
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {/* Challenge Level Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-brand-cream border border-brand-ink/30 text-xs font-mono font-bold text-brand-ink">
            <Layers className="w-3.5 h-3.5 text-brand-orange" />
            <span>{tAssess('challengeLabel', { label: challengeLabel })}</span>
          </div>

          {/* Timer */}
          <div className="flex items-center gap-1.5 px-3 py-1 bg-brand-cream border border-brand-ink text-xs font-mono font-bold text-brand-ink">
            <Clock className="w-3.5 h-3.5 text-brand-orange" />
            <span>{formatTime(timeRemaining)}</span>
          </div>

          {/* Progress */}
          <span className="text-xs font-semibold text-brand-ink/70 hidden sm:inline">
            {answeredCount} / {totalQuestions}
          </span>
        </div>
      </div>

      {/* Main Question Card */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-4 sm:p-8 shadow-editorial space-y-6">
        {/* Metadata Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-brand-ink/10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">{currentQ.skillName}</Badge>
            {currentQ.section && (
              <Badge variant="paper">{currentQ.section.replace(/_/g, ' ')}</Badge>
            )}
            <Badge level={currentQ.targetLevel as any}>{currentQ.difficulty}</Badge>
            <span className="text-xs font-semibold text-brand-ink/60">
              {tAssess('topicLabel')} {currentQ.topic}
            </span>
          </div>
          <span className="text-[10px] font-mono text-brand-ink/50 uppercase">
            {tAssess('sourceLabel')} {currentQ.sourceType.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Prompt */}
        <h2 className="text-lg sm:text-xl font-semibold text-brand-ink leading-relaxed">
          {currentQ.questionText || currentQ.prompt}
        </h2>

        {/* Code Snippet (if provided) */}
        {currentQ.codeSnippet && (
          <div className="border border-brand-ink bg-brand-ink text-brand-paper p-3 sm:p-4 font-mono text-xs overflow-x-auto rounded-none">
            <pre>{currentQ.codeSnippet}</pre>
          </div>
        )}

        {/* Options List */}
        <div className="space-y-3 pt-2">
          {currentQ.options?.map((option, idx) => {
            const isSelected = currentAnswer === option;
            const letter = String.fromCharCode(65 + idx);

            return (
              <button
                key={option}
                type="button"
                onClick={() => handleSelectOption(option)}
                className={`w-full p-3.5 sm:p-4 text-left border-[1.5px] transition-all flex items-start gap-3 ${
                  isSelected
                    ? 'bg-brand-orange text-white border-brand-ink shadow-editorial-sm -translate-y-0.5'
                    : 'bg-brand-cream text-brand-ink border-brand-ink/40 hover:bg-brand-paper hover:border-brand-ink'
                }`}
              >
                <span
                  className={`w-6 h-6 border flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                    isSelected
                      ? 'bg-white text-brand-ink border-white'
                      : 'bg-brand-paper text-brand-ink border-brand-ink'
                  }`}
                >
                  {letter}
                </span>
                <span className="text-sm font-medium leading-relaxed">{option}</span>
              </button>
            );
          })}
        </div>

        {/* Beginner Education Mode: Pedagogical Explanation Box (Step 72) */}
        {revealedExplanation && (
          <div className="p-4 border-[1.5px] border-brand-ink bg-brand-paper shadow-sm space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-brand-ink uppercase">
              <Info className="w-3.5 h-3.5 text-brand-orange" />
              <span>{tAssess('conceptTestedHeading')}</span>
            </div>
            <p className="text-xs text-brand-ink/80 leading-relaxed">{revealedExplanation}</p>
          </div>
        )}

        {/* Navigation Controls: Strict Next/Submit Button State Machine */}
        <div className="pt-6 border-t border-brand-ink/20 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <Button
            variant="outline"
            size="md"
            onClick={handlePrev}
            disabled={currentIndex === 0 || isSaving || isSubmitting}
            className="w-full sm:w-auto justify-center"
          >
            &larr; {tCommon('previous')}
          </Button>

          {isLastQuestion ? (
            <Button
              variant="accent"
              size="md"
              onClick={handleSubmitAssessment}
              disabled={!hasAnsweredCurrent || isSubmitting || isSaving}
              className="w-full sm:w-auto justify-center"
            >
              {isSubmitting ? tAssess('evaluatingDiagnostic') : tAssess('submitAssessmentArrow')}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              onClick={handleNext}
              disabled={!hasAnsweredCurrent || isSaving || isSubmitting}
              className="w-full sm:w-auto justify-center"
            >
              {isSaving ? tCommon('saving') : tAssess('nextQuestionArrow')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
