'use client';

import { Link } from '@/i18n/navigation';
import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { formatDynamicStatus } from '@/i18n/dynamic-labels';

import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import {
  ChallengeDifficultyBand,
  PROGRAMIZ_IO_CHALLENGES,
  ProgramizChallenge,
  getProgramizChallengeById,
} from '@/lib/practice/programiz-io-challenges';
import {
  ChallengeLanguage,
  IOResultRow,
  runChallengeTestCases,
} from '@/lib/execution/multi-lang-evaluator';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { R1SequentialWorkspace } from '@/components/practice/r1-sequential-workspace';

const ALL_LANGUAGES: Array<'All' | ChallengeLanguage> = [
  'All',
  'Python',
  'JavaScript',
  'SQL',
  'HTML/CSS',
  'Java',
  'C',
  'C++',
];

const DIFFICULTIES: Array<'All' | ChallengeDifficultyBand> = [
  'All',
  'Very Easy',
  'Easy',
  'Medium',
  'Hard',
];

type ChallengeStatus = 'All' | 'Solved' | 'Attempted' | 'Not Started';

function PracticeArenaInner() {
  const tPrac = useTranslations('Practice');
  const tLearn = useTranslations('Learning');
  const tDyn = useTranslations('Dynamic');
  const searchParams = useSearchParams();
  const requestedChallengeId = searchParams.get('challenge');
  const requestedTopic = searchParams.get('topic');
  const requestedSkill = searchParams.get('skill');
  const requestedRole = searchParams.get('role');

  const { state, recordPracticeCompletion } = useCandidateState();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(activeRoleSlug);

  // Persistent solved & attempted state
  const [passedIds, setPassedIds] = useState<string[]>([]);
  const [attemptedIds, setAttemptedIds] = useState<string[]>([]);
  const [xpTotal, setXpTotal] = useState<number>(0);

  // Filters on Challenge Hub
  const [languageFilter, setLanguageFilter] = useState<'All' | ChallengeLanguage>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | ChallengeDifficultyBand>('All');
  const [statusFilter, setStatusFilter] = useState<ChallengeStatus>('All');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [roleMatchOnly, setRoleMatchOnly] = useState<boolean>(true);
  const [practiceView, setPracticeView] = useState<'R1_SEQUENTIAL' | 'CATALOG'>('R1_SEQUENTIAL');

  // Active 3-Pane Workspace Challenge
  const [activeChallenge, setActiveChallenge] = useState<ProgramizChallenge | null>(null);
  const [leftTab, setLeftTab] = useState<'problem' | 'examples' | 'flow'>('problem');
  const [code, setCode] = useState<string>('');
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runMode, setRunMode] = useState<'RUN' | 'SUBMIT' | null>(null);
  const [resultRows, setResultRows] = useState<IOResultRow[]>([]);
  const [verdictBanner, setVerdictBanner] = useState<{
    passedAll: boolean;
    passedCount: number;
    totalCount: number;
    runtimeError?: string;
    timeMs: number;
  } | null>(null);

  // Hydrate persisted challenge states
  useEffect(() => {
    try {
      const savedPassed = localStorage.getItem('l2h_passed_practice_challenges');
      const savedAttempted = localStorage.getItem('l2h_attempted_practice_challenges');
      const savedXp = localStorage.getItem('l2h_practice_xp');
      if (savedPassed) setPassedIds(JSON.parse(savedPassed));
      if (savedAttempted) setAttemptedIds(JSON.parse(savedAttempted));
      if (savedXp) setXpTotal(Number(savedXp) || 0);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Open specific challenge if navigated from Learning Hub (?challenge=...)
  useEffect(() => {
    if (requestedChallengeId) {
      const isR1Id = /^(py|da|ml)-\d+$/i.test(requestedChallengeId);
      if (isR1Id) {
        setPracticeView('R1_SEQUENTIAL');
        return;
      }
      const found = getProgramizChallengeById(requestedChallengeId);
      if (found) {
        setPracticeView('CATALOG');
        openChallengeWorkspace(found);
      }
    } else if (requestedSkill) {
      const matched = PROGRAMIZ_IO_CHALLENGES.find(
        (c) =>
          c.targetSkill.toLowerCase().includes(requestedSkill.toLowerCase()) ||
          c.roleSlugs.includes(activeRoleSlug)
      );
      if (matched) setRoleMatchOnly(true);
    }
  }, [requestedChallengeId, requestedSkill]);

  const rolePrimaryLanguages = useMemo(() => {
    const raw = (currentRole?.codingLanguages || []).join(' ').toLowerCase();
    const matched = new Set<ChallengeLanguage>();
    if (raw.includes('python')) matched.add('Python');
    if (raw.includes('javascript') || raw.includes('typescript')) matched.add('JavaScript');
    if (raw.includes('sql')) matched.add('SQL');
    if (raw.includes('html') || raw.includes('css')) matched.add('HTML/CSS');
    if (raw.includes('java') && !raw.includes('javascript')) matched.add('Java');
    if (/\bjava\b/i.test(raw)) matched.add('Java');
    if (/\bc\b/i.test(raw) || raw.includes('c++')) matched.add('C++');
    if (/\bc\b/i.test(raw)) matched.add('C');
    return matched;
  }, [currentRole]);

  const availableTopics = useMemo(() => {
    const base = roleMatchOnly
      ? PROGRAMIZ_IO_CHALLENGES.filter((c) => c.roleSlugs.includes(activeRoleSlug))
      : PROGRAMIZ_IO_CHALLENGES;
    return ['All', ...Array.from(new Set(base.map((c) => c.topic)))];
  }, [roleMatchOnly, activeRoleSlug]);

  const filteredChallenges = useMemo(() => {
    return PROGRAMIZ_IO_CHALLENGES.filter((c) => {
      if (roleMatchOnly && !c.roleSlugs.includes(activeRoleSlug)) return false;
      if (languageFilter !== 'All' && c.language !== languageFilter) return false;
      if (difficultyFilter !== 'All' && c.difficulty !== difficultyFilter) return false;
      if (topicFilter !== 'All' && c.topic !== topicFilter) return false;

      const isSolved = passedIds.includes(c.id);
      const isAttempted = attemptedIds.includes(c.id);
      if (statusFilter === 'Solved' && !isSolved) return false;
      if (statusFilter === 'Attempted' && (!isAttempted || isSolved)) return false;
      if (statusFilter === 'Not Started' && (isSolved || isAttempted)) return false;
      return true;
    });
  }, [
    roleMatchOnly,
    activeRoleSlug,
    languageFilter,
    difficultyFilter,
    topicFilter,
    statusFilter,
    passedIds,
    attemptedIds,
  ]);

  function openChallengeWorkspace(ch: ProgramizChallenge) {
    setActiveChallenge(ch);
    setLeftTab('problem');
    setRunMode(null);
    setResultRows([]);
    setVerdictBanner(null);
    try {
      const savedDraft = localStorage.getItem(`l2h_code_draft_${ch.id}`);
      setCode(savedDraft || ch.starterCode);
    } catch {
      setCode(ch.starterCode);
    }
  }

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    if (activeChallenge) {
      try {
        localStorage.setItem(`l2h_code_draft_${activeChallenge.id}`, nextCode);
      } catch {}
    }
  };

  const handleRestoreDefault = () => {
    if (!activeChallenge) return;
    handleCodeChange(activeChallenge.starterCode);
    setResultRows([]);
    setVerdictBanner(null);
    setRunMode(null);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 1800);
    } catch {}
  };

  const markAttempted = (challengeId: string) => {
    if (!attemptedIds.includes(challengeId)) {
      const next = [...attemptedIds, challengeId];
      setAttemptedIds(next);
      try {
        localStorage.setItem('l2h_attempted_practice_challenges', JSON.stringify(next));
      } catch {}
    }
  };

  const handleRunVisibleSamples = async () => {
    if (!activeChallenge || isRunning) return;
    setIsRunning(true);
    setRunMode('RUN');
    markAttempted(activeChallenge.id);

    const visibleCases = activeChallenge.testCases.filter((t) => !t.isHidden).slice(0, 2);
    const res = await runChallengeTestCases(activeChallenge.language, code, visibleCases);
    setResultRows(res.rows);
    setVerdictBanner({
      passedAll: res.allPassed,
      passedCount: res.passedCount,
      totalCount: res.totalCount,
      runtimeError: res.runtimeError,
      timeMs: res.executionTimeMs,
    });
    setIsRunning(false);
  };

  const handleSubmitAndPass = async () => {
    if (!activeChallenge || isRunning) return;
    setIsRunning(true);
    setRunMode('SUBMIT');
    markAttempted(activeChallenge.id);

    const allCases = activeChallenge.testCases.slice(0, 5);
    const res = await runChallengeTestCases(activeChallenge.language, code, allCases);
    setResultRows(res.rows);
    setVerdictBanner({
      passedAll: res.allPassed,
      passedCount: res.passedCount,
      totalCount: res.totalCount,
      runtimeError: res.runtimeError,
      timeMs: res.executionTimeMs,
    });

    // Mark Passed ONLY when 5/5 test cases pass
    if (res.allPassed && res.totalCount === 5) {
      const alreadyPassed = passedIds.includes(activeChallenge.id);
      if (!alreadyPassed) {
        const nextPassed = [...passedIds, activeChallenge.id];
        const nextXp = xpTotal + activeChallenge.xpReward;
        setPassedIds(nextPassed);
        setXpTotal(nextXp);
        try {
          localStorage.setItem('l2h_passed_practice_challenges', JSON.stringify(nextPassed));
          localStorage.setItem('l2h_practice_xp', String(nextXp));
        } catch {}

        await recordPracticeCompletion(activeChallenge.targetSkill, 100, {
          challengeTitle: activeChallenge.title,
          passedTests: 5,
          totalTests: 5,
        });
      }
    }

    setIsRunning(false);
  };

  // =========================================================================
  // VIEW A: 3-PANE COMPILER WORKSPACE & I/O CHECKER
  // =========================================================================
  if (activeChallenge) {
    const isSolved = passedIds.includes(activeChallenge.id);

    return (
      <div
        className={`space-y-4 ${
          isFullScreen
            ? 'fixed inset-0 z-50 bg-[#EEF0FA] p-4 sm:p-6 overflow-y-auto'
            : 'animate-in fade-in'
        }`}
      >
        {/* Top Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveChallenge(null);
                setIsFullScreen(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E293B] hover:text-[#4F46E5]"
            >
              <ArrowLeft className="w-4 h-4" />
              {tPrac('allChallengesBtn')}
            </button>
            <span className="text-slate-300">|</span>
            <h1 className="font-display text-base sm:text-lg font-bold uppercase text-[#1E293B]">
              {activeChallenge.title}
            </h1>
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[#1E293B] text-white">
              {activeChallenge.language}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#1E293B]">
              +{activeChallenge.xpReward} XP
            </span>
            {isSolved && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {tPrac('passedCheck')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
            <span>{tPrac('skillLabel', { skill: activeChallenge.targetSkill })}</span>
            <button
              type="button"
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-[#1E293B] hover:border-[#4F46E5]"
              title={isFullScreen ? tPrac('exitFullScreen') : tPrac('fullScreen')}
            >
              {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 3-Zone Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT PANE: Problem Drawer (4 cols) */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex border-b border-slate-200 bg-slate-50/70">
              {(
                [
                  { id: 'problem', label: tPrac('tabProblem') },
                  { id: 'examples', label: tPrac('tabExamples') },
                  { id: 'flow', label: tPrac('tabFlow') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeftTab(tab.id)}
                  className={`flex-1 py-3 px-2 text-xs font-bold transition-colors border-b-2 ${
                    leftTab === tab.id
                      ? 'border-[#4F46E5] text-[#4F46E5] bg-white'
                      : 'border-transparent text-[#475569] hover:text-[#1E293B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5 space-y-4 text-sm text-[#475569] max-h-[580px] overflow-y-auto">
              {leftTab === 'problem' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] text-[#4F46E5]">
                      {activeChallenge.difficulty}
                    </span>
                    <span className="text-xs font-semibold text-[#475569]">
                      {tPrac('topicMeta', { topic: activeChallenge.topic })}
                    </span>
                  </div>
                  <p className="leading-relaxed text-[#1E293B] font-medium">
                    {activeChallenge.problemStatement}
                  </p>
                  <div className="space-y-2.5 pt-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                      {tPrac('sampleIO')}
                    </h3>
                    {activeChallenge.examples.map((ex, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-mono space-y-1"
                      >
                        <div>
                          <strong className="text-[#1E293B]">{tPrac('inputLabel')}</strong>{' '}
                          <span className="whitespace-pre-wrap">{ex.input}</span>
                        </div>
                        <div>
                          <strong className="text-[#16A34A]">{tPrac('expectedLabel')}</strong>{' '}
                          <span>{ex.output}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {leftTab === 'examples' && (
                <div className="space-y-4">
                  {activeChallenge.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5 text-xs"
                    >
                      <div className="font-bold text-[#1E293B]">{tPrac('exampleNum', { num: i + 1 })}</div>
                      <div className="font-mono">
                        <strong>{tPrac('inShort')}</strong> {ex.input}
                      </div>
                      <div className="font-mono text-[#16A34A]">
                        <strong>{tPrac('outShort')}</strong> {ex.output}
                      </div>
                      <p className="text-[#475569] pt-1">{ex.explanation}</p>
                    </div>
                  ))}
                  <div className="space-y-2 pt-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                      {tPrac('guidedHints')}
                    </h3>
                    {activeChallenge.hints.map((h, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-[#FEF3C7]/60 border border-amber-200 text-xs font-medium text-[#1E293B]"
                      >
                        {tPrac('hintNum', { num: i + 1 })} {h}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {leftTab === 'flow' && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                    {tPrac('execTracerSteps')}
                  </h3>
                  {activeChallenge.traceSteps.map((step, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-[#EEF2FF]/60 border border-[#4F46E5]/20 text-xs font-semibold text-[#1E293B]"
                    >
                      {step}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* CENTER + RIGHT PANES (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* CENTER PANE: Theme-Matched Light Code Editor */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono font-bold text-[#1E293B]">
                    {activeChallenge.fileName}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestoreDefault}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#475569] hover:text-[#1E293B]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {tPrac('restoreDefault')}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#475569] hover:text-[#1E293B]"
                  >
                    {copiedNotice ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedNotice ? tPrac('copiedBtn') : tPrac('copyBtn')}
                  </button>
                </div>
              </div>

              <textarea
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                spellCheck={false}
                aria-label={tPrac('codeEditorLabel')}
                className="w-full h-72 p-4 bg-[#F8FAFC] font-mono text-xs sm:text-sm text-[#1E293B] focus:outline-none resize-y leading-relaxed"
              />

              <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#475569]">
                  <strong>{tPrac('runCode')}</strong> {tPrac('runSubmitHelp')}
                </span>
                <div className="flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isRunning}
                    onClick={handleRunVisibleSamples}
                    className="rounded-xl text-xs font-bold"
                  >
                    <Play className="w-3.5 h-3.5 mr-1.5" />
                    {isRunning && runMode === 'RUN' ? tPrac('running') : tPrac('runCode')}
                  </Button>
                  <Button
                    type="button"
                    variant="accent"
                    size="sm"
                    disabled={isRunning}
                    onClick={handleSubmitAndPass}
                    className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold"
                  >
                    <Send className="w-3.5 h-3.5 mr-1.5" />
                    {isRunning && runMode === 'SUBMIT' ? tPrac('checkingFive') : `${tPrac('submitAndPassBtn')} →`}
                  </Button>
                </div>
              </div>
            </div>

            {/* RIGHT/BOTTOM PANE: Output & Automated I/O Checker Table */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#1E293B]">
                  {tPrac('ioEngineTitle')}
                </h2>
                {verdictBanner && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[#475569]">
                      {verdictBanner.timeMs}ms
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        verdictBanner.passedAll
                          ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                          : 'bg-red-50 text-[#DC2626] border border-red-200'
                      }`}
                    >
                      {runMode === 'SUBMIT' && verdictBanner.passedAll
                        ? tPrac('passedTestsBadge', { passed: verdictBanner.passedCount })
                        : tPrac('casesMatchedBadge', { passed: verdictBanner.passedCount, total: verdictBanner.totalCount })}
                    </span>
                  </div>
                )}
              </div>

              {verdictBanner?.runtimeError && (
                <div className="p-3 rounded-xl bg-red-50 border border-[#DC2626]/30 text-xs font-semibold text-[#DC2626]">
                  {verdictBanner.runtimeError}
                </div>
              )}

              {resultRows.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-center text-xs text-[#475569]">
                  {tPrac('ioIdleHint')}
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[#1E293B] uppercase">
                      <tr>
                        <th className="py-2.5 px-3 font-bold">{tPrac('colCaseInput')}</th>
                        <th className="py-2.5 px-3 font-bold">{tPrac('colExpectedOutput')}</th>
                        <th className="py-2.5 px-3 font-bold">{tPrac('colYourOutput')}</th>
                        <th className="py-2.5 px-3 font-bold text-right">{tPrac('colStatus')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {resultRows.map((row) => (
                        <tr key={row.id} className="bg-white">
                          <td className="py-2.5 px-3 font-mono text-[#1E293B]">
                            <div className="font-sans font-semibold text-[11px] text-[#475569]">
                              {row.name}
                            </div>
                            {row.isHidden ? (
                              <span className="italic text-slate-400">{tPrac('hiddenEdgeCaseInput')}</span>
                            ) : (
                              row.inputDisplay
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[#1E293B]">
                            {row.isHidden ? tPrac('hiddenTag') : row.expectedOutput}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[#475569]">
                            {row.isHidden
                              ? row.passed
                                ? tPrac('matchedExpected')
                                : tPrac('didNotMatch')
                              : row.actualOutput}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            {row.passed ? (
                              <span className="inline-flex items-center gap-1 font-bold text-[#16A34A]">
                                <Check className="w-3.5 h-3.5" /> {tPrac('matchCheck')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-bold text-[#DC2626]">
                                <X className="w-3.5 h-3.5" /> {tPrac('mismatchCross')}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: PROGRAMIZ-STYLE CHALLENGE HUB
  // =========================================================================
  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="yellow">{tPrac('arenaBadge')}</Badge>
            {requestedTopic && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
                {tPrac('topicBadge', { topic: requestedTopic })}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            {tPrac('hubHeading')}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            {tPrac('hubDescPrefix')}{' '}
            <strong className="text-[#1E293B]">{currentRole?.title || tPrac('yourCareerGoal')}</strong>. {tPrac('hubDescSuffix')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPracticeView('R1_SEQUENTIAL')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-all ${
              practiceView === 'R1_SEQUENTIAL'
                ? 'bg-brand-orange text-white border-brand-orange shadow-editorial-sm'
                : 'bg-white text-brand-ink border-slate-900/10 hover:bg-brand-cream/60'
            }`}
          >
            {tPrac('seqPathwaysBtn')}
          </button>
          <button
            type="button"
            onClick={() => setPracticeView('CATALOG')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-all ${
              practiceView === 'CATALOG'
                ? 'bg-brand-ink text-white border-brand-ink shadow-editorial-sm'
                : 'bg-white text-brand-ink border-slate-900/10 hover:bg-brand-cream/60'
            }`}
          >
            {tPrac('fullCatalogBtn', { count: PROGRAMIZ_IO_CHALLENGES.length })}
          </button>
        </div>
      </div>

      {practiceView === 'R1_SEQUENTIAL' ? (
        <R1SequentialWorkspace
          userId={state.user.email || state.user.id || 'demo-learner'}
          targetCareerSlug={activeRoleSlug}
          requestedRoleSlug={requestedRole}
          requestedChallengeId={requestedChallengeId}
          onChallengePassed={(skillName, score, challengeTitle) => {
            void recordPracticeCompletion(skillName, score, {
              challengeTitle,
              passedTests: 1,
              totalTests: 1,
            });
          }}
        />
      ) : (
      /* Main Split: Left Filter Sidebar + Minimal Challenge List */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Filter Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-5">
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
              {tPrac('scopeLabel')}
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRoleMatchOnly(true)}
                className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold border ${
                  roleMatchOnly
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : 'bg-white text-[#475569] border-slate-200'
                }`}
              >
                {tPrac('myRoleScope')}
              </button>
              <button
                type="button"
                onClick={() => setRoleMatchOnly(false)}
                className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold border ${
                  !roleMatchOnly
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : 'bg-white text-[#475569] border-slate-200'
                }`}
              >
                {tPrac('allCountScope', { count: PROGRAMIZ_IO_CHALLENGES.length })}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
              {tPrac('languagesLabel')}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {ALL_LANGUAGES.map((lang) => {
                const isActive = languageFilter === lang;
                const isRoleMatch = lang !== 'All' && rolePrimaryLanguages.has(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguageFilter(lang)}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all ${
                      isActive
                        ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                        : isRoleMatch
                        ? 'bg-[#EEF2FF] text-[#4F46E5] border-[#4F46E5]/30'
                        : 'bg-white text-[#475569] border-slate-200'
                    }`}
                  >
                    {lang === 'All' ? tDyn('all') : lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
              {tPrac('difficultyLabel')}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficultyFilter(diff)}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                    difficultyFilter === diff
                      ? 'bg-[#1E293B] text-white border-[#1E293B]'
                      : 'bg-white text-[#475569] border-slate-200'
                  }`}
                >
                  {diff === 'All' ? tDyn('all') : diff}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
              {tPrac('statusLabel')}
            </h2>
            <div className="grid grid-cols-2 gap-1.5">
              {(['All', 'Solved', 'Attempted', 'Not Started'] as ChallengeStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`py-1.5 px-2 rounded-xl text-xs font-semibold border ${
                    statusFilter === st
                      ? 'bg-[#EEF2FF] text-[#4F46E5] border-[#4F46E5]'
                      : 'bg-white text-[#475569] border-slate-200'
                  }`}
                >
                  {formatDynamicStatus(st, tDyn)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
              {tPrac('topicTagsLabel')}
            </h2>
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
            >
              {availableTopics.map((t) => (
                <option key={t} value={t}>
                  {t === 'All' ? tDyn('all') : t}
                </option>
              ))}
            </select>
          </div>
        </aside>

        {/* Main Minimal Challenge Rows */}
        <div className="lg:col-span-9 space-y-3">
          {filteredChallenges.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
              <p className="text-sm font-bold text-[#1E293B]">
                {tPrac('noFilterMatch')}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLanguageFilter('All');
                  setDifficultyFilter('All');
                  setStatusFilter('All');
                  setTopicFilter('All');
                  setRoleMatchOnly(false);
                }}
              >
                {tPrac('showAllChallengesBtn')}
              </Button>
            </div>
          ) : (
            filteredChallenges.map((ch) => {
              const isSolved = passedIds.includes(ch.id);
              const isAttempted = attemptedIds.includes(ch.id);
              return (
                <div
                  key={ch.id}
                  className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                    isSolved
                      ? 'border-[#16A34A]/50'
                      : 'border-slate-200 hover:border-[#4F46E5]/50'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base sm:text-lg font-bold uppercase text-[#1E293B]">
                        {ch.title}
                      </h3>
                      {isSolved && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> {tPrac('passedCheck')}
                        </span>
                      )}
                      {!isSolved && isAttempted && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#1E293B]">
                          {tPrac('attemptedTag')}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-md font-bold bg-[#1E293B] text-white">
                        {ch.language}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full font-semibold bg-slate-100 text-[#475569]">
                        {ch.difficulty}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full font-bold bg-[#FEF3C7] text-[#1E293B]">
                        +{ch.xpReward} XP
                      </span>
                      <span className="text-[#475569] font-medium">
                        &bull; {ch.topic}
                      </span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="accent"
                    size="sm"
                    onClick={() => openChallengeWorkspace(ch)}
                    className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold shrink-0"
                  >
                    {isSolved ? `${tPrac('reviewCodeBtn')} →` : `${tPrac('solveBtn')} →`}
                  </Button>
                </div>
              );
            })
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
            <span>{tPrac('lookingForMore')}</span>
            <div className="flex items-center gap-3">
              <Link href={ROUTES.app.practice.sql} className="font-bold text-[#4F46E5] hover:underline">
                {tPrac('sqlPlaygroundLink')} &rarr;
              </Link>
              <Link href={ROUTES.app.practice.role} className="font-bold text-[#4F46E5] hover:underline">
                {tPrac('roleTracksLink')} &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

export default function PracticeArenaPage() {
  const tPrac = useTranslations('Practice');
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-[#475569]">
          {tPrac('loadingArena')}
        </div>
      }
    >
      <PracticeArenaInner />
    </Suspense>
  );
}
