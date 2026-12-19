'use client';

import { Link } from '@/i18n/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';

import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Lock,
  Play,
  Send,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ROUTES } from '@/lib/routes';
import { mapCareerSlugToR1Pathway } from '@/lib/data/careers-data';
import { runChallengeTestCases } from '@/lib/execution/multi-lang-evaluator';
import { CodeEditorPane } from './code-editor-pane';

interface R1RoleSummary {
  role_slug: string;
  role_title: string;
  description: string;
  total_challenges: number;
  completed_count: number;
  highest_passed_seq: number;
  earned_badges_count: number;
}

interface R1ChallengeSummary {
  challenge_id: string;
  role_slug: string;
  sequence_number: number;
  level_code: string;
  difficulty_label: string;
  title: string;
  skill_tested: string;
  badge_title: string;
  description: string;
  instructions: string;
  io_format: string;
  constraints: string;
  starter_code: Record<string, string>;
  supported_languages: string[];
  examples: Array<{ input: string; output: string }>;
  public_tests: Array<{ name: string; stdin: string; expected: string }>;
  max_score: number;
  pass_threshold: number;
  remediation_topic: string;
  is_unlocked: boolean;
  is_completed: boolean;
  best_score: number;
  attempts_count: number;
  badge_status: string;
}

function inferR1RoleFromChallengeId(cid?: string | null): string | null {
  const s = (cid || '').toLowerCase();
  if (s.startsWith('py-')) return 'python-developer';
  if (s.startsWith('da-')) return 'data-analyst';
  if (s.startsWith('ml-')) return 'ai-ml-engineer';
  return null;
}

export const R1SequentialWorkspace: React.FC<{
  userId: string;
  targetCareerSlug?: string;
  requestedRoleSlug?: string | null;
  requestedChallengeId?: string | null;
  onChallengePassed?: (skillName: string, score: number, challengeTitle: string) => void;
}> = ({
  userId,
  targetCareerSlug,
  requestedRoleSlug,
  requestedChallengeId,
  onChallengePassed,
}) => {
  const tArena = useTranslations('ArenaUI');
  const locale = useLocale();
  const initialRole =
    inferR1RoleFromChallengeId(requestedChallengeId) ||
    (requestedRoleSlug && ['python-developer', 'data-analyst', 'ai-ml-engineer'].includes(requestedRoleSlug)
      ? requestedRoleSlug
      : null) ||
    mapCareerSlugToR1Pathway(targetCareerSlug) ||
    'python-developer';

  const [roles, setRoles] = useState<R1RoleSummary[]>([]);
  const [selectedRoleSlug, setSelectedRoleSlug] = useState<string>(initialRole);
  const [challenges, setChallenges] = useState<R1ChallengeSummary[]>([]);
  const [activeChallengeId, setActiveChallengeId] = useState<string>(
    inferR1RoleFromChallengeId(requestedChallengeId) ? String(requestedChallengeId) : 'py-01'
  );
  const [activeLanguage, setActiveLanguage] = useState<'python' | 'javascript'>('python');
  const [code, setCode] = useState<string>('');
  const [customInput, setCustomInput] = useState<string>('');
  const [outputTab, setOutputTab] = useState<'output' | 'tests' | 'history'>('tests');
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [runMode, setRunMode] = useState<'RUN' | 'SUBMIT' | null>(null);
  const [runResult, setRunResult] = useState<any>(null);
  const [submitResult, setSubmitResult] = useState<any>(null);
  const [attemptsHistory, setAttemptsHistory] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadRoles = useCallback(async () => {
    try {
      const res = await fetch(`/api/r1/challenges?user_id=${encodeURIComponent(userId)}`, {
        headers: getLocaleHeaders(locale),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErrorMsg(d?.error || 'Could not reach sequential challenge service.');
        return;
      }
      const data = await res.json();
      if (Array.isArray(data.roles)) {
        setRoles(data.roles);
      }
      setErrorMsg(null);
    } catch {
      setErrorMsg('Failed to connect to coding challenge backend.');
    }
  }, [userId]);

  const loadRoleChallenges = useCallback(
    async (slug: string, preserveActive = false) => {
      try {
        const res = await fetch(
          `/api/r1/challenges?role_slug=${encodeURIComponent(slug)}&user_id=${encodeURIComponent(userId)}`,
          { headers: getLocaleHeaders(locale) }
        );
        if (!res.ok) return;
        const data = await res.json();
        const list: R1ChallengeSummary[] = Array.isArray(data.challenges) ? data.challenges : [];
        setChallenges(list);

        if (list.length > 0) {
          const target =
            (preserveActive && list.find((c) => c.challenge_id === activeChallengeId)) ||
            list.find((c) => c.is_unlocked && !c.is_completed) ||
            list[0];
          setActiveChallengeId(target.challenge_id);
          setCode(target.starter_code?.[activeLanguage] || target.starter_code?.python || '');
          setCustomInput(target.public_tests?.[0]?.stdin || '');
        }
      } catch {}
    },
    [userId, activeChallengeId, activeLanguage]
  );

  const loadChallengeDetail = useCallback(
    async (cid: string) => {
      try {
        const res = await fetch(
          `/api/r1/challenges?challenge_id=${encodeURIComponent(cid)}&user_id=${encodeURIComponent(userId)}`,
          { headers: getLocaleHeaders(locale) }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.attempts_history)) {
          setAttemptsHistory(data.attempts_history);
        }
      } catch {}
    },
    [userId]
  );

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  useEffect(() => {
    loadRoleChallenges(selectedRoleSlug, false);
    setRunResult(null);
    setSubmitResult(null);
  }, [selectedRoleSlug]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (activeChallengeId) {
      loadChallengeDetail(activeChallengeId);
    }
  }, [activeChallengeId, loadChallengeDetail]);

  const activeChallenge = challenges.find((c) => c.challenge_id === activeChallengeId) || challenges[0] || null;

  const handleSelectChallenge = (ch: R1ChallengeSummary) => {
    setActiveChallengeId(ch.challenge_id);
    setCode(ch.starter_code?.[activeLanguage] || ch.starter_code?.python || '');
    setCustomInput(ch.public_tests?.[0]?.stdin || '');
    setRunResult(null);
    setSubmitResult(null);
    setErrorMsg(null);
  };

  const handleLanguageChange = (lang: 'python' | 'javascript') => {
    setActiveLanguage(lang);
    if (activeChallenge) {
      setCode(activeChallenge.starter_code?.[lang] || '');
    }
  };

  const handleRun = async (useCustomStdin: boolean) => {
    if (!activeChallenge) return;
    setIsExecuting(true);
    setRunMode('RUN');
    setErrorMsg(null);
    setSubmitResult(null);
    setOutputTab(useCustomStdin ? 'output' : 'tests');
    try {
      const res = await fetch('/api/r1/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          action: 'run',
          user_id: userId,
          challenge_id: activeChallenge.challenge_id,
          language: activeLanguage,
          code,
          ...(useCustomStdin ? { custom_stdin: customInput } : {}),
        }),
      });
      const data = await res.json();
      if (data?.sandbox_fallback) {
        const evalLang = activeLanguage === 'javascript' ? 'JavaScript' : 'Python';
        if (useCustomStdin) {
          const workerRes = await runChallengeTestCases(evalLang, code, [
            {
              id: 'custom',
              name: 'Custom Input Run',
              inputDisplay: customInput || '(none)',
              stdin: customInput,
              expectedOutput: '',
              isHidden: false,
            },
          ]);
          const row = workerRes.rows[0];
          setRunResult({
            mode: 'CUSTOM_INPUT',
            status: row?.error ? 'RUNTIME_ERROR' : 'OK',
            stdout: row?.actualOutput === '(empty)' ? '' : row?.actualOutput || '',
            error: row?.error || workerRes.runtimeError || null,
            execution_time_ms: workerRes.executionTimeMs,
          });
        } else {
          const workerRes = await runChallengeTestCases(
            evalLang,
            code,
            (activeChallenge.public_tests || []).map((pt, i) => ({
              id: `pub-${i}`,
              name: pt.name,
              inputDisplay: pt.stdin || '(none)',
              stdin: pt.stdin,
              expectedOutput: pt.expected,
              isHidden: false,
            }))
          );
          setRunResult({
            mode: 'PUBLIC_SAMPLE_RUN',
            status: workerRes.runtimeError ? 'RUNTIME_ERROR' : workerRes.allPassed ? 'ACCEPTED' : 'WRONG_ANSWER',
            passed_count: workerRes.passedCount,
            total_count: workerRes.totalCount,
            execution_time_ms: workerRes.executionTimeMs,
            error: workerRes.runtimeError || null,
            public_results: workerRes.rows.map((r, i) => ({
              name: r.name,
              stdin: activeChallenge.public_tests[i]?.stdin || '',
              expected: r.expectedOutput,
              actual_output: r.actualOutput,
              passed: r.passed,
              error: r.error,
            })),
          });
        }
        return;
      }
      setRunResult(data);
    } catch {
      setErrorMsg('Execution request failed. Check backend connection.');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeChallenge || !activeChallenge.is_unlocked) return;
    setIsExecuting(true);
    setRunMode('SUBMIT');
    setErrorMsg(null);
    setOutputTab('tests');
    try {
      const res = await fetch('/api/r1/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          action: 'submit',
          user_id: userId,
          challenge_id: activeChallenge.challenge_id,
          language: activeLanguage,
          code,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.detail || data?.error || 'Submission rejected.');
        return;
      }
      if (data?.sandbox_fallback) {
        const evalLang = activeLanguage === 'javascript' ? 'JavaScript' : 'Python';
        const workerRes = await runChallengeTestCases(
          evalLang,
          code,
          (activeChallenge.public_tests || []).map((pt, i) => ({
            id: `pub-${i}`,
            name: pt.name,
            inputDisplay: pt.stdin || '(none)',
            stdin: pt.stdin,
            expectedOutput: pt.expected,
            isHidden: false,
          }))
        );
        setSubmitResult({
          challenge_id: activeChallenge.challenge_id,
          role_slug: activeChallenge.role_slug,
          status: workerRes.allPassed ? 'PUBLIC_PASSED_SERVER_REQUIRED' : 'WRONG_ANSWER',
          score: workerRes.totalCount > 0 ? Math.round((workerRes.passedCount / workerRes.totalCount) * 100) : 0,
          pass_threshold: activeChallenge.pass_threshold,
          passed: false,
          passed_tests: workerRes.passedCount,
          total_tests: workerRes.totalCount,
          execution_time_ms: workerRes.executionTimeMs,
          error:
            'Browser Web Worker verified public sample tests, but hidden-test grading and R1 badge issuance require the FastAPI sandbox (`API_URL`).',
          public_results: workerRes.rows.map((r, i) => ({
            name: r.name,
            stdin: activeChallenge.public_tests[i]?.stdin || '',
            expected: r.expectedOutput,
            actual_output: r.actualOutput,
            passed: r.passed,
            error: r.error,
          })),
        });
        return;
      }
      setSubmitResult(data);
      if (data?.passed && onChallengePassed) {
        onChallengePassed(activeChallenge.skill_tested, Number(data.score || 100), activeChallenge.title);
      }
      await Promise.all([loadRoles(), loadRoleChallenges(selectedRoleSlug, true), loadChallengeDetail(activeChallenge.challenge_id)]);
    } catch {
      setErrorMsg('Submit failed. Ensure backend sandbox is reachable.');
    } finally {
      setIsExecuting(false);
    }
  };

  const nextUnlockedChallenge = challenges.find(
    (c) => activeChallenge && c.sequence_number === activeChallenge.sequence_number + 1 && c.is_unlocked
  );

  return (
    <div className="space-y-6">
      {/* Error / Offline Banner */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-[#FBCFE8]/65 border border-slate-900/10 text-xs font-bold text-brand-rose shadow-editorial-sm">
          {errorMsg}
        </div>
      )}

      {/* 3 Sequential Career Pathway Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {roles.map((r, idx) => {
          const active = r.role_slug === selectedRoleSlug;
          const pastelBgs = ['bg-[#FDE68A]/55', 'bg-[#A7F3D0]/55', 'bg-[#FBCFE8]/60'];
          const inactiveBg = pastelBgs[idx % pastelBgs.length];
          return (
            <button
              key={r.role_slug}
              type="button"
              onClick={() => setSelectedRoleSlug(r.role_slug)}
              className={`text-left p-5 rounded-3xl border transition-all duration-200 ${
                active
                  ? 'border-brand-orange bg-white shadow-editorial -translate-y-0.5 ring-2 ring-brand-orange/25'
                  : `border-slate-900/10 ${inactiveBg} shadow-editorial-sm hover:shadow-editorial hover:-translate-y-0.5`
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant={active ? 'orange' : 'paper'}>
                  {tArena('passedRatio', { passed: r.completed_count, total: r.total_challenges })}
                </Badge>
                <span className="text-[11px] font-mono font-bold text-brand-ink/70">
                  {tArena('badgesRatio', { count: r.earned_badges_count })}
                </span>
              </div>
              <div className="font-display text-lg font-bold uppercase text-brand-ink mt-2.5">
                {r.role_title}
              </div>
              <p className="text-xs text-brand-ink/75 line-clamp-2 mt-1">{r.description}</p>
            </button>
          );
        })}
      </div>

      {/* Sequential Challenge Ribbon (1 -> 10 with Lock/Pass State) */}
      <div className="bg-white rounded-3xl border border-slate-900/10 shadow-editorial p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-brand-ink">
            {tArena('sequentialHeader')}
          </span>
          <div className="flex items-center gap-3 text-xs">
            <Link href={ROUTES.app.skillProof.home} className="font-bold text-brand-orange hover:underline">
              {tArena('verifiedPortfolioLink')}
            </Link>
            <Link href={ROUTES.app.learning.home} className="font-bold text-brand-ink hover:underline">
              {tArena('nextLearningHubLink')}
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {challenges.map((ch) => {
            const isActive = ch.challenge_id === activeChallenge?.challenge_id;
            return (
              <button
                key={ch.challenge_id}
                type="button"
                onClick={() => handleSelectChallenge(ch)}
                className={`px-3.5 py-2 rounded-2xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                  isActive
                    ? 'bg-brand-orange text-white border-brand-orange shadow-editorial-sm'
                    : ch.is_completed
                    ? 'bg-[#A7F3D0]/65 text-brand-ink border-slate-900/10'
                    : ch.is_unlocked
                    ? 'bg-brand-cream/70 text-brand-ink border-slate-900/10 hover:bg-[#FDE68A]/60'
                    : 'bg-white/60 text-brand-ink/50 border-slate-900/10'
                }`}
              >
                {ch.is_completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-ink" />
                ) : !ch.is_unlocked ? (
                  <Lock className="w-3 h-3" />
                ) : null}
                <span>
                  #{ch.sequence_number} {ch.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Programiz-Inspired Workspace: Left Spec + Right Editor + Lower Output/Tests Panel */}
      {activeChallenge && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT PANEL: Problem Spec */}
            <Card className="lg:col-span-5 bg-white rounded-3xl border border-slate-900/10 p-6 space-y-4">
              <div className="space-y-1.5 border-b border-slate-900/10 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="yellow">#{activeChallenge.sequence_number} &bull; {activeChallenge.difficulty_label}</Badge>
                  <Badge variant={activeChallenge.badge_status === 'EARNED' ? 'orange' : 'paper'}>
                    {tArena('badgeLabel', { status: activeChallenge.badge_status })}
                  </Badge>
                </div>
                <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                  {activeChallenge.title}
                </h2>
                <div className="text-xs font-semibold text-brand-ink/70">
                  {tArena('rolePrefix')} {activeChallenge.role_slug.replace(/-/g, ' ').toUpperCase()} &bull; {tArena('skillPrefix')} <strong>{activeChallenge.skill_tested}</strong>
                </div>
              </div>

              {!activeChallenge.is_unlocked && (
                <div className="p-3.5 rounded-2xl bg-[#FDE68A]/55 border border-slate-900/10 text-xs font-bold text-brand-ink flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    {tArena('lockedNotice', { prev: activeChallenge.sequence_number - 1 })}
                  </span>
                </div>
              )}

              <div className="space-y-3 text-xs leading-relaxed text-brand-ink">
                <div>
                  <div className="font-extrabold uppercase text-[10px] text-brand-ink/60">{tArena('descHeading')}</div>
                  <p className="mt-0.5">{activeChallenge.description}</p>
                </div>
                <div>
                  <div className="font-extrabold uppercase text-[10px] text-brand-ink/60">{tArena('instructionsHeading')}</div>
                  <p className="mt-0.5">{activeChallenge.instructions}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-2xl bg-brand-cream/70 border border-slate-900/10">
                  <div>
                    <div className="font-bold uppercase text-[10px] text-brand-ink/60">{tArena('ioFormatHeading')}</div>
                    <div className="font-mono text-[11px]">{activeChallenge.io_format}</div>
                  </div>
                  <div>
                    <div className="font-bold uppercase text-[10px] text-brand-ink/60">{tArena('constraintsHeading')}</div>
                    <div className="font-mono text-[11px]">{activeChallenge.constraints}</div>
                  </div>
                </div>

                <div>
                  <div className="font-extrabold uppercase text-[10px] text-brand-ink/60 mb-1.5">{tArena('examplesHeading')}</div>
                  <div className="space-y-2">
                    {activeChallenge.examples.map((ex, idx) => (
                      <div key={idx} className="p-3 rounded-2xl bg-brand-cream/55 border border-slate-900/10 font-mono text-[11px]">
                        <div><strong>{tArena('inPrefix')}</strong> {ex.input}</div>
                        <div><strong>{tArena('expectedOutPrefix')}</strong> {ex.output}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            {/* RIGHT PANEL: Editor + Controls */}
            <div className="lg:col-span-7 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-3xl border border-slate-900/10 shadow-editorial-sm p-3.5">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-brand-orange" />
                  <label htmlFor="seq-lang-select" className="text-xs font-bold uppercase text-brand-ink">
                    {tArena('languageLabel')}
                  </label>
                  <select
                    id="seq-lang-select"
                    value={activeLanguage}
                    onChange={(e) => handleLanguageChange(e.target.value as 'python' | 'javascript')}
                    className="h-9 px-3 rounded-xl border border-slate-900/15 bg-brand-cream/50 text-xs font-bold text-brand-ink focus:outline-none focus:border-brand-orange"
                  >
                    <option value="python">{tArena('langPython')}</option>
                    <option value="javascript">{tArena('langJs')}</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isExecuting}
                    onClick={() => handleRun(false)}
                  >
                    <Play className="w-3.5 h-3.5 mr-1" />
                    {isExecuting && runMode === 'RUN' ? tArena('runningBtn') : tArena('runSampleBtn')}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={isExecuting || !activeChallenge.is_unlocked}
                    onClick={handleSubmit}
                  >
                    <Send className="w-3.5 h-3.5 mr-1" />
                    {isExecuting && runMode === 'SUBMIT'
                      ? tArena('gradingBtn')
                      : activeChallenge.is_unlocked
                      ? tArena('submitGradeBtn')
                      : tArena('lockedBtn')}
                  </Button>
                </div>
              </div>

              <CodeEditorPane
                code={code}
                onChange={setCode}
                language={activeLanguage}
                onReset={() => setCode(activeChallenge.starter_code?.[activeLanguage] || '')}
              />

              {/* LOWER PANEL: Custom Input, Output, Test Results & Attempt History */}
              <div className="bg-white rounded-3xl border border-slate-900/10 shadow-editorial-sm p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 pb-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {(['tests', 'output', 'history'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setOutputTab(tab)}
                        className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold uppercase transition-all ${
                          outputTab === tab
                            ? 'bg-brand-orange text-white border-brand-orange shadow-sm'
                            : 'bg-brand-cream/55 text-brand-ink border-slate-900/10 hover:bg-brand-cream'
                        }`}
                      >
                        {tab === 'tests'
                          ? tArena('tabTests')
                          : tab === 'output'
                          ? tArena('tabOutput')
                          : tArena('tabAttempts', { count: attemptsHistory.length })}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] font-mono text-brand-ink/70">
                    {tArena('passThreshold', { pct: activeChallenge.pass_threshold })}
                  </div>
                </div>

                {/* Submission / Run Verdict Banner */}
                {submitResult && (
                  <div
                    className={`p-3.5 rounded-2xl border text-xs space-y-2 ${
                      submitResult.passed
                        ? 'bg-[#A7F3D0]/55 border-slate-900/10 text-brand-ink'
                        : 'bg-[#FBCFE8]/65 border-slate-900/10 text-brand-ink'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                      <span>
                        {tArena('verdictLine', { status: submitResult.status, score: submitResult.score, passed: submitResult.passed_tests, total: submitResult.total_tests, attempt: submitResult.attempt_number, ms: submitResult.execution_time_ms })}
                      </span>
                      {submitResult.badge_awarded && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-yellow text-brand-ink border border-slate-900/10">
                          <Award className="w-3.5 h-3.5" /> {tArena('earnedBadge', { title: submitResult.badge_awarded.badge_title })}
                        </span>
                      )}
                    </div>
                    {submitResult.error && (
                      <pre className="p-2.5 rounded-xl bg-white border border-slate-900/10 font-mono text-[11px] overflow-x-auto">
                        {submitResult.error}
                      </pre>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {!submitResult.passed && submitResult.remediation_topic && (
                        <Link href={`${ROUTES.app.learning.home}?skill=${encodeURIComponent(activeChallenge.skill_tested)}&challenge=${encodeURIComponent(activeChallenge.challenge_id)}`}>
                          <Button type="button" variant="outline" size="sm">
                            <BookOpen className="w-3.5 h-3.5 mr-1" /> {tArena('studyInHub', { topic: submitResult.remediation_topic })}
                          </Button>
                        </Link>
                      )}
                      {submitResult.passed && nextUnlockedChallenge && (
                        <Button
                          type="button"
                          variant="accent"
                          size="sm"
                          onClick={() => handleSelectChallenge(nextUnlockedChallenge)}
                        >
                          {tArena('unlockNextChallenge', { seq: nextUnlockedChallenge.sequence_number, title: nextUnlockedChallenge.title })} <ChevronRight className="w-3.5 h-3.5 ml-1" />
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {outputTab === 'output' && (
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="seq-custom-stdin" className="font-bold uppercase text-[10px] text-brand-ink/70">
                          {tArena('customInputLabel')}
                        </label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isExecuting}
                          onClick={() => handleRun(true)}
                        >
                          {tArena('runCustomInputBtn')}
                        </Button>
                      </div>
                      <textarea
                        id="seq-custom-stdin"
                        rows={3}
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        className="w-full p-2.5 rounded-2xl border border-slate-900/15 bg-brand-cream/40 font-mono text-xs focus:outline-none focus:border-brand-orange"
                        placeholder={tArena('customInputPlaceholder')}
                      />
                    </div>
                    <div>
                      <div className="font-bold uppercase text-[10px] text-brand-ink/70 mb-1">
                        {tArena('programOutputLabel')}
                      </div>
                      <pre className="p-3 rounded-2xl bg-brand-cream/55 border border-slate-900/10 font-mono text-xs min-h-[60px] max-h-40 overflow-auto whitespace-pre-wrap">
                        {runResult?.error
                          ? `Error (${runResult.status}):\n${runResult.error}`
                          : runResult?.stdout ?? tArena('outputEmptyHint')}
                      </pre>
                    </div>
                  </div>
                )}

                {outputTab === 'tests' && (
                  <div className="space-y-2 text-xs">
                    {(submitResult?.public_results || runResult?.public_results || activeChallenge.public_tests || []).map(
                      (tc: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 rounded-2xl bg-brand-cream/50 border border-slate-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-[11px]"
                        >
                          <div>
                            <div className="font-bold text-brand-ink">{tc.name}</div>
                            {tc.actual_output !== undefined && (
                              <div className="text-brand-ink/75">
                                {tArena('actualLabel')} <code>{tc.actual_output || '(empty)'}</code> | {tArena('expectedLabel')} <code>{tc.expected}</code>
                              </div>
                            )}
                          </div>
                          {'passed' in tc && (
                            <Badge variant={tc.passed ? 'yellow' : 'rose'}>
                              {tc.passed ? tArena('passedStatus') : tArena('failedStatus')}
                            </Badge>
                          )}
                        </div>
                      )
                    )}
                    {submitResult?.hidden_summary && (
                      <div className="p-3 rounded-2xl bg-[#FDE68A]/55 border border-slate-900/10 flex items-center justify-between text-xs">
                        <span className="font-bold inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-brand-orange" />
                          {tArena('hiddenEval', { passed: submitResult.hidden_summary.hidden_passed, total: submitResult.hidden_summary.hidden_total })}
                        </span>
                        <span className="text-[11px] text-brand-ink/65">
                          {tArena('hiddenPolicyNote')}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {outputTab === 'history' && (
                  <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                    {attemptsHistory.length > 0 ? (
                      attemptsHistory.map((att) => (
                        <div
                          key={att.submission_id}
                          className="p-3 rounded-2xl bg-brand-cream/55 border border-slate-900/10 flex items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-bold">{tArena('attemptNum', { num: att.attempt_number })}</span> &bull; {att.language} &bull;{' '}
                            <span className="font-mono">{att.status}</span>
                          </div>
                          <div className="font-mono font-bold">
                            {att.score}/100 ({att.passed_tests}/{att.total_tests}) &bull; {att.execution_time_ms}ms
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-brand-ink/70">{tArena('noAttemptsYet')}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
