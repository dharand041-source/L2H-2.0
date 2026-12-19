'use client';

import { Link, useRouter } from '@/i18n/navigation';
import React, { useState, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';

import { Clock, ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import {
  generateAssessmentBlueprint,
  buildAssessmentSession,
  evaluateAssessmentSession,
  UserHistoryRecord,
} from '@/lib/assessment';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export interface AssessmentCategoryRunnerProps {
  categoryId: string;
  title: string;
  badgeText: string;
  blueprintType: 'BASELINE' | 'TECHNICAL_SPECIALTY' | 'COMPANY_PATTERN' | 'APTITUDE';
}

export function AssessmentCategoryRunner({
  categoryId,
  title,
  badgeText,
  blueprintType,
}: AssessmentCategoryRunnerProps) {
  const router = useRouter();
  const { state, recordAssessmentCompletion } = useCandidateState();
  const tComp = useTranslations('Components');
  const tCommon = useTranslations('Common');
  const tAssess = useTranslations('Assessments');
  const categoryKeyMap: Record<string, { titleKey: string; badgeKey: string }> = {
    advanced: { titleKey: 'cat_advanced_title', badgeKey: 'cat_advanced_badge' },
    aptitude: { titleKey: 'cat_aptitude_title', badgeKey: 'cat_aptitude_badge' },
    company: { titleKey: 'cat_company_title', badgeKey: 'cat_company_badge' },
    logical: { titleKey: 'cat_logical_title', badgeKey: 'cat_logical_badge' },
    role: { titleKey: 'cat_role_title', badgeKey: 'cat_role_badge' },
    technical: { titleKey: 'cat_technical_title', badgeKey: 'cat_technical_badge' },
  };
  const resolvedBadge = categoryKeyMap[categoryId] ? tAssess(categoryKeyMap[categoryId].badgeKey) : badgeText;
  const resolvedTitle = categoryKeyMap[categoryId] ? tAssess(categoryKeyMap[categoryId].titleKey) : title;
  const roleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(roleSlug);

  const questions = useMemo(() => {
    const blueprint = generateAssessmentBlueprint(roleSlug, blueprintType, 'MEDIUM');
    const existingHistory: UserHistoryRecord[] = (state.seenQuestionIds || []).map((qId) => ({
      questionId: qId,
      normalizedHash: qId,
      questionFamily: 'PREV',
      variantGroupId: 'PREV_GRP',
      seenAt: new Date().toISOString(),
      answeredCorrectly: true,
      timeTakenSeconds: 45,
    }));
    return buildAssessmentSession(blueprint, existingHistory);
  }, [roleSlug, blueprintType, state.seenQuestionIds]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(`l2h_cat_answers_${categoryId}_${roleSlug}`);
      if (stored) setSelectedAnswers(JSON.parse(stored));
      else setSelectedAnswers({});
      setCurrentIndex(0);
    } catch {}
  }, [categoryId, roleSlug]);

  const handleSelectOption = (questionId: string, option: string) => {
    const updated = { ...selectedAnswers, [questionId]: option };
    setSelectedAnswers(updated);
    try {
      sessionStorage.setItem(`l2h_cat_answers_${categoryId}_${roleSlug}`, JSON.stringify(updated));
    } catch {}
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const evaluation = evaluateAssessmentSession(questions, selectedAnswers, roleSlug);
      const seenQuestionsPayload = questions.map((q) => ({
        questionId: q.id,
        normalizedHash: q.normalizedHash,
        questionFamily: q.questionFamily,
        variantGroupId: q.variantGroupId,
        correct: selectedAnswers[q.id] === q.correctAnswer,
        score: selectedAnswers[q.id] === q.correctAnswer ? 100 : 0,
      }));
      await recordAssessmentCompletion(evaluation.score, {
        questions: questions.map((q) => ({ id: q.id, prompt: q.questionText || q.prompt || '' })),
        answers: selectedAnswers,
        calibratedSkills: evaluation.skillBreakdown.map((sb) => ({
          skillName: sb.skillName,
          calibratedLevel: sb.level,
          score: sb.score,
          confidence: 0.85,
        })),
        seenQuestions: seenQuestionsPayload,
      });
      try {
        sessionStorage.removeItem(`l2h_cat_answers_${categoryId}_${roleSlug}`);
      } catch {}
      router.push(ROUTES.app.assessments.results(categoryId));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (questions.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4">
        <p className="text-sm font-bold text-brand-ink">{tComp('noQuestions')}</p>
        <Link href={ROUTES.app.assessments.home}>
          <Button variant="primary">{tComp('backToAssessments')}</Button>
        </Link>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex] || questions[0];
  const currentSelected = selectedAnswers[currentQuestion.id];
  const answeredCount = Object.keys(selectedAnswers).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.assessments.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tComp('assessmentsHub')}
        </Link>
        <div className="flex items-center gap-3 text-xs font-bold uppercase text-brand-ink/70">
          <Clock className="w-3.5 h-3.5 text-brand-orange" />
          <span>{tComp('answeredCount', { answered: answeredCount, total: questions.length })}</span>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="editorial-badge bg-brand-rose text-white text-[10px]">{resolvedBadge}</span>
          <span className="text-xs font-mono font-bold uppercase text-brand-ink/70">
            {currentRole?.title || tCommon('candidate')}
          </span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-brand-ink">
          {resolvedTitle}
        </h1>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {questions.map((q, idx) => (
          <button
            key={q.id}
            type="button"
            onClick={() => setCurrentIndex(idx)}
            className={`w-8 h-8 text-xs font-bold border transition-colors ${
              idx === currentIndex
                ? 'bg-brand-ink text-white border-brand-ink'
                : selectedAnswers[q.id]
                ? 'bg-brand-yellow text-brand-ink border-brand-ink'
                : 'bg-brand-paper text-brand-ink border-brand-ink/40'
            }`}
          >
            {idx + 1}
          </button>
        ))}
      </div>

      <Card accentBorder="rose" className="p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-brand-ink/15 pb-3">
          <div className="flex items-center gap-2">
            <Badge level={currentQuestion.difficulty}>{currentQuestion.skillName}</Badge>
            <span className="text-xs font-semibold text-brand-ink/70">{currentQuestion.topic}</span>
          </div>
          <span className="text-[11px] font-mono font-bold text-brand-ink/60 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-orange" /> {tComp('antiRepVerified')}
          </span>
        </div>

        <p className="text-base sm:text-lg font-bold text-brand-ink leading-relaxed">
          {currentQuestion.prompt}
        </p>

        <div className="space-y-3">
          {(currentQuestion.options || []).map((option, oIdx) => {
            const isSelected = currentSelected === option;
            return (
              <button
                key={oIdx}
                type="button"
                onClick={() => handleSelectOption(currentQuestion.id, option)}
                className={`w-full text-left p-4 border-[1.5px] transition-all text-xs sm:text-sm font-semibold flex items-center gap-3 ${
                  isSelected
                    ? 'bg-brand-ink text-white border-brand-ink shadow-editorial-sm'
                    : 'bg-brand-cream text-brand-ink border-brand-ink/40 hover:border-brand-ink hover:bg-brand-paper'
                }`}
              >
                <span className="w-6 h-6 border border-current flex items-center justify-center text-[11px] font-mono shrink-0">
                  {String.fromCharCode(65 + oIdx)}
                </span>
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-brand-ink/15">
          <Button
            variant="outline"
            size="sm"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          >
            &larr; {tCommon('previous')}
          </Button>

          {currentIndex < questions.length - 1 ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
            >
              {tCommon('next')} <ArrowRight className="w-3.5 h-3.5 ml-1 inline" />
            </Button>
          ) : (
            <Button variant="accent" size="md" disabled={isSubmitting} onClick={handleSubmit}>
              {isSubmitting ? tComp('evaluatingBtn') : tComp('submitAssessmentBtn')}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
