'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { 
  ArrowRight, 
  CheckCircle2, 
  Compass, 
  Layers, 
  ShieldCheck, 
  Briefcase, 
  Sparkles, 
  RefreshCw, 
  Cpu, 
  BarChart3, 
  Users, 
  Megaphone,
  Terminal,
  BookOpen,
  Award,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  FileText,
  FolderGit2,
  Mic,
  Settings
} from 'lucide-react';
import { EditorialNav } from '@/components/layout/editorial-nav';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Metric } from '@/components/ui/metric';
import { ProgressRing } from '@/components/ui/progress-ring';
import { SplitText, BlurText, SpotlightCard } from '@/components/reactbits';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { readR2WorkflowProgress } from '@/lib/r2/workflow-state';

interface LoopStage {
  step: string;
  title: string;
  tag: string;
  accentColor: string;
  bgTag: string;
  lead: string;
  exampleData: any;
  nextAction: string;
}

export default function HomePage() {
  const tHome = useTranslations('Home');
  const tFeature = useTranslations('Feature');
  const tCommon = useTranslations('Common');
  const tDynamic = useTranslations('Dynamic');
  const [activeLoopIndex, setActiveLoopIndex] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const { state } = useCandidateState();
  const activeRole = getCareerBySlug(state.targetCareerSlug);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let isMounted = true;
    async function checkAuth() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (isMounted && session?.user) {
          setIsAuthenticated(true);
          return;
        }
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (isMounted) {
          setIsAuthenticated(Boolean(user));
        }
      } catch {}
    }
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        setIsAuthenticated(Boolean(session?.user));
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const [onboardingComplete, setOnboardingComplete] = useState<boolean>(true);

  React.useEffect(() => {
    setOnboardingComplete(readR2WorkflowProgress().currentStage === 'completed');
  }, []);

  const journeyHref = isAuthenticated
    ? onboardingComplete
      ? ROUTES.app.dashboard
      : ROUTES.onboarding
    : ROUTES.auth.signup;

  const loopStages: LoopStage[] = [
    {
      step: '01',
      title: tHome('phase1Title'),
      tag: tHome('phase1Tag'),
      accentColor: 'border-t-brand-orange',
      bgTag: 'bg-brand-paper',
      lead: tHome('phase1Lead'),
      exampleData: {
        targetRole: 'Full Stack Developer',
        track: 'Technical Track',
        averageSalary: '$105,000 / year',
        requiredCompetencies: ['JavaScript (L4)', 'React (L3)', 'Node.js (L3)', 'SQL (L3)', 'Docker (L2)'],
      },
      nextAction: tHome('phase1Next')
    },
    {
      step: '02',
      title: tHome('phase2Title'),
      tag: tHome('phase2Tag'),
      accentColor: 'border-t-brand-rose',
      bgTag: 'bg-brand-rose text-white',
      lead: tHome('phase2Lead'),
      exampleData: {
        assessmentTaken: 'Full Stack Baseline Diagnostic',
        questionsCount: '15 Questions (Coding, SQL, Multi-Select)',
        calibratedLevels: 'JavaScript: L3 · React: L2 · Node.js: L1 · SQL: L2',
        diagnosticVerdict: 'Strong foundational logic. Asynchronous backend gaps identified.'
      },
      nextAction: tHome('phase2Next')
    },
    {
      step: '03',
      title: tHome('phase3Title'),
      tag: tHome('phase3Tag'),
      accentColor: 'border-t-brand-rose',
      bgTag: 'bg-brand-rose text-white',
      lead: tHome('phase3Lead'),
      exampleData: {
        priorityGaps: [
          { skill: 'Node.js', current: 'L1', target: 'L3', gap: '2 Levels (Critical)' },
          { skill: 'React', current: 'L2', target: 'L3', gap: '1 Level (High)' },
          { skill: 'SQL & DBs', current: 'L2', target: 'L3', gap: '1 Level (Medium)' }
        ],
        readinessScore: 68
      },
      nextAction: tHome('phase3Next')
    },
    {
      step: '04',
      title: tHome('phase4Title'),
      tag: tHome('phase4Tag'),
      accentColor: 'border-t-brand-pink',
      bgTag: 'bg-brand-pink text-brand-ink',
      lead: tHome('phase4Lead'),
      exampleData: {
        activeModules: [
          { provider: 'freeCodeCamp', course: 'Node.js & Express Microservices', duration: '14 hrs' },
          { provider: 'MDN Web Docs', course: 'Deep Dive: Event Loop & Async Streams', duration: '2 hrs' },
          { provider: 'SQLBolt', course: 'Relational Aggregations & Joins', duration: '3 hrs' }
        ]
      },
      nextAction: tHome('phase4Next')
    },
    {
      step: '05',
      title: tHome('phase5Title'),
      tag: tHome('phase5Tag'),
      accentColor: 'border-t-brand-yellow',
      bgTag: 'bg-brand-yellow text-brand-ink',
      lead: tHome('phase5Lead'),
      exampleData: {
        activeChallenge: 'REST API Rate-Limiter Middleware',
        category: 'Backend Architecture',
        passRate: '12 / 12 Test Cases Passed',
        efficiencyScore: '42ms Execution (Top 10%)'
      },
      nextAction: tHome('phase5Next')
    },
    {
      step: '06',
      title: tHome('phase6Title'),
      tag: tHome('phase6Tag'),
      accentColor: 'border-t-brand-orange',
      bgTag: 'bg-brand-orange text-white',
      lead: tHome('phase6Lead'),
      exampleData: {
        projectTitle: 'ATS Resume Verified: 86 / 100',
        verifiedArtifacts: 'Role Keywords + Quantified Bullet Impact + STAR Prep',
        rubricEvaluation: 'Interview Readiness: 89 / 100',
        skillEvidenceCreated: 'Node.js Level upgraded from L1 to L3 · Practice I/O Verified'
      },
      nextAction: tHome('phase6Next')
    },
    {
      step: '07',
      title: tHome('phase7Title'),
      tag: tHome('phase7Tag'),
      accentColor: 'border-t-brand-ink',
      bgTag: 'bg-brand-ink text-brand-paper',
      lead: tHome('phase7Lead'),
      exampleData: {
        interviewScorecard: '88% Communication · 92% Technical Accuracy',
        matchedOpportunity: 'Apex Media & Cloud Labs · Junior Full Stack Dev',
        eligibilityVerdict: '91% Match Score · All Core Requirements Satisfied',
        applicationMethod: 'Direct External Application with Audit Trail'
      },
      nextAction: tHome('phase7Next')
    }
  ];

  const featuredOccupations = [
    { 
      role: 'Full Stack Developer', 
      category: 'Software Engineering', 
      track: 'TECHNICAL', 
      icon: Cpu, 
      salary: '$105k', 
      skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
      demand: 'Very High' 
    },
    { 
      role: 'Data Scientist', 
      category: 'Data & AI', 
      track: 'TECHNICAL', 
      icon: BarChart3, 
      salary: '$118k', 
      skills: ['Python', 'SQL', 'Machine Learning', 'Pandas'],
      demand: 'Very High' 
    },
    { 
      role: 'Associate Product Manager', 
      category: 'Product & Design', 
      track: 'HYBRID', 
      icon: Layers, 
      salary: '$92k', 
      skills: ['PRD Writing', 'Roadmapping', 'User Research', 'Figma'],
      demand: 'High' 
    },
    { 
      role: 'Digital Marketing Specialist', 
      category: 'Marketing & Growth', 
      track: 'NON_TECHNICAL', 
      icon: Megaphone, 
      salary: '$68k', 
      skills: ['SEO Strategy', 'Content Analytics', 'Conversion Rate', 'Copywriting'],
      demand: 'High' 
    },
    { 
      role: 'Talent Acquisition Partner', 
      category: 'Operations & HR', 
      track: 'NON_TECHNICAL', 
      icon: Users, 
      salary: '$74k', 
      skills: ['Boolean Sourcing', 'Structured Interviewing', 'ATS Systems', 'Offer Negotiation'],
      demand: 'Steady' 
    },
    { 
      role: 'UI/UX Product Designer', 
      category: 'Product & Design', 
      track: 'HYBRID', 
      icon: Sparkles, 
      salary: '$89k', 
      skills: ['Design Systems', 'Design Tokens', 'User Heuristics', 'Prototyping'],
      demand: 'High' 
    },
  ];

  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col bg-grid-subtle">
      <EditorialNav />

      <main className="flex-1 py-6 sm:py-10 space-y-8 sm:space-y-12">
        {/* ====================================================================
            HERO SECTION: PASTEL BENTO SAAS COMPOSITION
        ==================================================================== */}
        <section className="px-3 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto bg-white rounded-[28px] border border-slate-900/10 shadow-editorial p-6 sm:p-10 lg:p-14">
            {/* Top metadata tags */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3 mb-6">
              <span className="editorial-badge bg-brand-yellow text-brand-ink text-[10px] sm:text-xs">
                {tHome('badgeArchitecture')}
              </span>
              <span className="editorial-badge bg-brand-blush text-brand-ink text-[10px] sm:text-xs">
                {tHome('badgeCareers')}
              </span>
              <span className="text-xs font-semibold tracking-wide text-brand-ink/65 hidden sm:inline">
                {tHome('badgeSubline')}
              </span>
            </div>

            {/* Hero Display Statement with thin pink vertical accent bar on the left */}
            <div className="border-b border-slate-900/10 pb-8 sm:pb-10">
              <h1 className="font-display-hero text-brand-ink tracking-tight border-l-4 border-brand-pink pl-5 sm:pl-7">
                <SplitText text={tHome('heroLine1')} /> <br />
                <span className="text-brand-orange inline-block hover:scale-[1.01] transition-transform">
                  <SplitText text={tHome('heroLine2')} delay={0.18} />
                </span>
              </h1>
              
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 pt-6 sm:pt-8 items-end">
                <div className="lg:col-span-8">
                  <p className="text-base sm:text-xl lg:text-2xl text-brand-ink/80 font-normal leading-relaxed max-w-3xl">
                    <BlurText text={tHome('heroDescription')} />
                  </p>
                </div>
                <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                  <Link href={journeyHref} className="w-full">
                    <Button variant="primary" size="lg" fullWidth className="text-base">
                      {isAuthenticated
                        ? onboardingComplete
                          ? tHome('ctaDashboard')
                          : tHome('ctaOnboarding')
                        : tHome('ctaGetStartedFree')}{' '}
                      <ArrowRight className="ml-2 w-5 h-5 inline" />
                    </Button>
                  </Link>
                  {!isAuthenticated ? (
                    <div className="flex gap-2">
                      <Link href={ROUTES.auth.login} className="flex-1">
                        <Button variant="outline" size="lg" fullWidth className="text-sm">
                          {tHome('ctaLogIn')}
                        </Button>
                      </Link>
                      <Link href="/careers" className="flex-1">
                        <Button variant="outline" size="lg" fullWidth className="text-sm">
                          {tHome('ctaCareersAtlas')}
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <Link href="/careers" className="w-full">
                      <Button variant="outline" size="lg" fullWidth className="text-base">
                        {tHome('ctaExploreCareers')}
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Key Metrics Banner with 4-column Bento Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 pt-8">
              <div className="rounded-2xl bg-[#FDE68A]/50 border border-slate-900/5 p-4 sm:p-5 transition-transform duration-200 hover:-translate-y-0.5">
                <Metric label={tHome('metricTaxonomyLabel')} value="500+" subtext={tHome('metricTaxonomySub')} />
              </div>
              <div className="rounded-2xl bg-[#A7F3D0]/50 border border-slate-900/5 p-4 sm:p-5 transition-transform duration-200 hover:-translate-y-0.5">
                <Metric label={tHome('metricCurriculaLabel')} value="100%" subtext={tHome('metricCurriculaSub')} />
              </div>
              <div className="rounded-2xl bg-[#FBCFE8]/55 border border-slate-900/5 p-4 sm:p-5 transition-transform duration-200 hover:-translate-y-0.5">
                <Metric label={tHome('metricEvidenceLabel')} value="L0→L5" subtext={tHome('metricEvidenceSub')} />
              </div>
              <div className="rounded-2xl bg-brand-cream/70 border border-slate-900/5 p-4 sm:p-5 transition-transform duration-200 hover:-translate-y-0.5">
                <Metric label={tHome('metricCompaniesLabel')} value="25+" subtext={tHome('metricCompaniesSub')} />
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================================
            INTERACTIVE CLOSED-LOOP ARCHITECTURE DEMONSTRATOR
        ==================================================================== */}
        <section className="px-3 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto bg-white rounded-[28px] border border-slate-900/10 shadow-editorial p-6 sm:p-10 lg:p-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
              <div>
                <span className="editorial-badge bg-brand-pink text-brand-ink mb-3">
                  {tHome('loopBadge')}
                </span>
                <h2 className="font-display-h1 text-brand-ink">
                  {tHome('loopHeading1')} <br />
                  <span className="text-brand-rose">{tHome('loopHeading2')}</span>
                </h2>
              </div>
              <p className="max-w-md text-sm text-brand-ink/75 mt-4 md:mt-0 font-medium">
                {tHome('loopSubheading')}
              </p>
            </div>

            {/* Step Navigation Ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 mb-8">
              {loopStages.map((stage, idx) => {
                const isActive = activeLoopIndex === idx;
                return (
                  <button
                    key={stage.step}
                    onClick={() => setActiveLoopIndex(idx)}
                    className={`text-left p-3.5 rounded-2xl border transition-all duration-200 ${
                      isActive
                        ? 'bg-brand-pink text-brand-ink border-brand-pink shadow-editorial-sm -translate-y-0.5'
                        : 'bg-brand-cream/55 text-brand-ink border-slate-900/10 hover:bg-brand-blush/40'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-widest opacity-60">
                      {tHome('phasePrefix', { step: stage.step })}
                    </span>
                    <span className="block font-display text-base sm:text-lg tracking-tight mt-0.5">
                      {stage.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Stage Live Walkthrough Console */}
            <div className="rounded-3xl border border-slate-900/10 bg-brand-cream/55 p-6 lg:p-10 shadow-editorial-sm">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Overview */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-4xl font-bold text-brand-orange">
                      {loopStages[activeLoopIndex].step}
                    </span>
                    <span className="editorial-badge bg-white text-brand-ink">
                      {loopStages[activeLoopIndex].tag}
                    </span>
                  </div>
                  <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-brand-ink">
                    {loopStages[activeLoopIndex].title}
                  </h3>
                  <p className="text-base text-brand-ink/80 font-medium leading-relaxed">
                    {loopStages[activeLoopIndex].lead}
                  </p>
                  <div className="pt-4 border-t border-slate-900/10">
                    <span className="text-xs font-bold uppercase tracking-wider text-brand-ink/60 block mb-1">
                      {tHome('downstreamLabel')}
                    </span>
                    <p className="text-sm font-semibold text-brand-orange flex items-center gap-1.5">
                      <ChevronRight className="w-4 h-4 inline" /> {loopStages[activeLoopIndex].nextAction}
                    </p>
                  </div>
                </div>

                {/* Right Data Telemetry Mockup */}
                <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-900/10 mb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-brand-ink flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-brand-orange" /> {tHome('simulatorTitle')}
                    </span>
                    <Badge variant="yellow">{tCommon('verifiedData')}</Badge>
                  </div>

                  {/* Dynamic Render based on active phase */}
                  {activeLoopIndex === 0 && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm font-semibold">
                        <span className="text-brand-ink/70">Target Role:</span>
                        <span className="font-bold text-brand-ink">{loopStages[0].exampleData.targetRole}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm font-semibold">
                        <span className="text-brand-ink/70">Industry Standard:</span>
                        <span className="text-brand-rose font-bold">ESCO #2512.1</span>
                      </div>
                      <div className="pt-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-brand-ink/70 block mb-2">
                          Extracted Competency Matrix:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {loopStages[0].exampleData.requiredCompetencies.map((comp: string) => (
                            <span key={comp} className="editorial-badge bg-brand-cream text-brand-ink text-xs">
                              {comp}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeLoopIndex === 1 && (
                    <div className="space-y-3">
                      <div className="text-sm font-semibold text-brand-ink">
                        Diagnostic Blueprint: <span className="font-bold text-brand-orange">15 Calibrated Items</span>
                      </div>
                      <div className="p-3 bg-brand-cream border border-brand-ink/30 text-xs font-mono space-y-1">
                        <div>&gt; JavaScript Lexical Closures: CORRECT (+1.0 L3)</div>
                        <div>&gt; React Reconciliation &amp; Hooks: CORRECT (+1.0 L2)</div>
                        <div>&gt; Node.js Event Loop Streams: INCORRECT (L1 Confirmed)</div>
                        <div>&gt; PostgreSQL Multi-Join: CORRECT (+1.0 L2)</div>
                      </div>
                      <div className="text-xs text-brand-ink/80 font-medium">
                        Anti-Repetition Engine: Question IDs recorded in attempt history. Will not be repeated for candidate.
                      </div>
                    </div>
                  )}

                  {activeLoopIndex === 2 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold uppercase">Role Readiness:</span>
                        <span className="font-display text-2xl text-brand-orange">68%</span>
                      </div>
                      <div className="space-y-2">
                        {loopStages[2].exampleData.priorityGaps.map((gap: any) => (
                          <div key={gap.skill} className="flex items-center justify-between p-2.5 bg-brand-cream border border-brand-ink/30 text-xs font-medium">
                            <span className="font-bold">{gap.skill}</span>
                            <span className="text-brand-ink/70">Current: {gap.current} → Target: {gap.target}</span>
                            <span className="editorial-badge bg-brand-rose text-white text-[10px]">{gap.gap}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeLoopIndex === 3 && (
                    <div className="space-y-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-brand-ink/70 block">
                        Synthesized Learning Curriculum:
                      </span>
                      {loopStages[3].exampleData.activeModules.map((mod: any) => (
                        <div key={mod.course} className="flex items-center justify-between p-2.5 bg-brand-cream border border-brand-ink/30 text-xs">
                          <div>
                            <span className="editorial-badge bg-brand-paper text-brand-ink mr-2 text-[10px]">{mod.provider}</span>
                            <span className="font-bold">{mod.course}</span>
                          </div>
                          <span className="text-brand-ink/70 font-semibold">{mod.duration}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeLoopIndex === 4 && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm font-semibold">
                        <span>Challenge:</span>
                        <span className="font-bold">{loopStages[4].exampleData.activeChallenge}</span>
                      </div>
                      <div className="p-3 bg-brand-ink text-brand-yellow font-mono text-xs rounded-sm">
                        <div>PASS: test_rate_limit_token_bucket (4ms)</div>
                        <div>PASS: test_concurrent_ip_sliding_window (18ms)</div>
                        <div>PASS: test_redis_ttl_expiry (20ms)</div>
                        <div className="text-white mt-1">Status: ALL 12 VERIFIED (100% Pass Rate)</div>
                      </div>
                    </div>
                  )}

                  {activeLoopIndex === 5 && (
                    <div className="space-y-3">
                      <div className="text-sm font-semibold">
                        ATS &amp; Interview Check: <span className="font-bold text-brand-orange">{loopStages[5].exampleData.projectTitle}</span>
                      </div>
                      <div className="p-3 bg-brand-cream border border-brand-ink/30 text-xs space-y-1.5">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-brand-orange" />
                          <span>ATS Compatibility Verified (Score ≥ 75 Gate Passed)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-brand-orange" />
                          <span>Quantified Impact Bullets &amp; Role Keywords Matched</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-brand-orange" />
                          <span>Adaptive AI Interview Readiness Score: 89%</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeLoopIndex === 6 && (
                    <div className="space-y-3">
                      <div className="p-3 bg-brand-cream border border-brand-ink/30 text-xs space-y-1.5">
                        <div className="font-bold text-brand-ink text-sm">Matched: Apex Media &amp; Cloud Labs</div>
                        <div className="text-brand-ink/80">Role: Junior Full Stack Developer · Remote / Hybrid</div>
                        <div className="text-brand-orange font-bold">Eligibility Verdict: 91% Match Score (All Core Requirements Satisfied)</div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="primary" size="sm" className="w-full">
                          View External Job Spec <ExternalLink className="w-3.5 h-3.5 ml-1 inline" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================================
            CAREER SPECTRUM: TECHNICAL & NON-TECHNICAL BENTO GRID
        ==================================================================== */}
        <section className="px-3 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto bg-white rounded-[28px] border border-slate-900/10 shadow-editorial p-6 sm:p-10 lg:p-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
              <div>
                <span className="editorial-badge bg-brand-yellow text-brand-ink mb-3">
                  {tHome('spectrumBadge')}
                </span>
                <h2 className="font-display-h1 text-brand-ink">
                  {tHome('spectrumHeading1')} <br />
                  <span className="text-brand-orange">{tHome('spectrumHeading2')}</span>
                </h2>
              </div>
              <Link href="/careers">
                <Button variant="outline" size="md">
                  {tHome('viewFullAtlas')}
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredOccupations.map((item, idx) => {
                const Icon = item.icon;
                const pastelTones = [
                  'bg-[#F9A8D4]/75',
                  'bg-[#FDE68A]/80',
                  'bg-[#A7F3D0]/80',
                  'bg-[#FBCFE8]/85',
                  'bg-[#FDE68A]/80',
                  'bg-[#A7F3D0]/80',
                ];
                return (
                  <SpotlightCard
                    key={item.role}
                    className={`flex flex-col justify-between ${pastelTones[idx % pastelTones.length]} border-slate-900/10`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-11 h-11 rounded-2xl bg-white border border-slate-900/10 shadow-sm flex items-center justify-center">
                          <Icon className="w-5 h-5 text-brand-ink" />
                        </div>
                        <Badge
                          variant={
                            item.track === 'TECHNICAL'
                              ? 'default'
                              : item.track === 'NON_TECHNICAL'
                              ? 'rose'
                              : 'paper'
                          }
                        >
                          {item.track === 'TECHNICAL'
                            ? tDynamic('trackTechnical')
                            : item.track === 'NON_TECHNICAL'
                            ? tDynamic('trackNonTechnical')
                            : tDynamic('trackHybrid')}
                        </Badge>
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wider text-brand-ink/70">
                        {item.category}
                      </span>
                      <h4 className="font-display text-2xl font-bold mt-1 mb-2 text-brand-ink">
                        {item.role}
                      </h4>
                      <div className="text-xs font-semibold text-brand-ink/80 mb-4">
                        {tHome('avgBenchmark')} <span className="font-bold text-brand-ink">{item.salary}</span> · {tHome('demandLabel')} <span className="text-brand-orange font-bold">{item.demand}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {item.skills.map((s) => (
                          <span
                            key={s}
                            className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/85 border border-slate-900/10 text-brand-ink"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-900/10 flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wide text-brand-ink">
                        {tHome('verifiedRoadmapAvailable')}
                      </span>
                      <ArrowRight className="w-4 h-4 text-brand-ink" />
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* ====================================================================
            OPEN RESOURCE PARTNER ECOSYSTEM
        ==================================================================== */}
        <section className="px-3 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto bg-white rounded-[28px] border border-slate-900/10 shadow-editorial p-8 sm:p-12 text-center">
            <span className="editorial-badge bg-brand-pink text-brand-ink mb-3">
              {tHome('partnersBadge')}
            </span>
            <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-brand-ink mb-4">
              {tHome('partnersHeading')}
            </h3>
            <p className="text-sm font-medium text-brand-ink/75 max-w-2xl mx-auto mb-8">
              {tHome('partnersDescription')}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 font-display text-base sm:text-lg text-brand-ink">
              <span className="px-5 py-2.5 rounded-2xl bg-brand-cream/70 border border-slate-900/10 shadow-editorial-sm">freeCodeCamp</span>
              <span className="px-5 py-2.5 rounded-2xl bg-[#FDE68A]/70 border border-slate-900/10 shadow-editorial-sm">MDN Web Docs</span>
              <span className="px-5 py-2.5 rounded-2xl bg-[#A7F3D0]/70 border border-slate-900/10 shadow-editorial-sm">Harvard CS50</span>
              <span className="px-5 py-2.5 rounded-2xl bg-[#FBCFE8]/75 border border-slate-900/10 shadow-editorial-sm">MIT OpenCourseWare</span>
              <span className="px-5 py-2.5 rounded-2xl bg-brand-cream/70 border border-slate-900/10 shadow-editorial-sm">NPTEL / SWAYAM</span>
              <span className="px-5 py-2.5 rounded-2xl bg-[#FDE68A]/70 border border-slate-900/10 shadow-editorial-sm">SQLBolt</span>
            </div>
          </div>
        </section>

        {/* ====================================================================
            ALL PLATFORM SECTIONS BENTO HUB (AVAILABLE DIRECTLY FROM HOMEPAGE)
        ==================================================================== */}
        <section id="workspace" className="px-3 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto bg-white rounded-[28px] border border-slate-900/10 shadow-editorial p-6 sm:p-10 lg:p-12 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="editorial-badge bg-brand-yellow text-brand-ink mb-3">
                  {isAuthenticated ? tFeature('badgeSignedIn') : tFeature('badgeGuest')}
                </span>
                <h2 className="font-display-h1 text-brand-ink">
                  {tFeature('title')}
                </h2>
                <p className="text-sm sm:text-base text-brand-ink/75 mt-2 max-w-2xl">
                  {isAuthenticated
                    ? tFeature('descriptionSignedIn', { name: state.user.name || tCommon('candidate') })
                    : tFeature('descriptionGuest')}
                </p>
              </div>
              <Link href={journeyHref}>
                <Button variant="primary" size="md">
                  {isAuthenticated ? tFeature('openFullDashboard') : tFeature('signInToSave')}
                </Button>
              </Link>
            </div>

            {isAuthenticated && (
              <div className="rounded-3xl bg-brand-cream/70 border border-slate-900/10 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-ink/60 block">{tFeature('targetCareer')}</span>
                    <span className="font-display text-lg font-bold text-brand-ink">{activeRole?.title || state.targetCareerSlug}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-ink/60 block">{tFeature('readinessScore')}</span>
                    <span className="font-display text-lg font-bold text-brand-orange">
                      {state.assessmentScore !== undefined ? `${state.readinessScore}%` : tFeature('readyToAssess')}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={ROUTES.app.assessments.home}>
                    <Button variant="accent" size="sm">{tFeature('takeAssessment')}</Button>
                  </Link>
                  <Link href={ROUTES.app.coach}>
                    <Button variant="outline" size="sm">{tFeature('askAiCoach')}</Button>
                  </Link>
                </div>
              </div>
            )}

            {/* Wide Featured Pastel Pink Card */}
            <Link
              href={isAuthenticated ? ROUTES.app.dashboard : ROUTES.auth.login}
              className="block rounded-3xl bg-[#F9A8D4] border border-slate-900/10 p-6 sm:p-8 shadow-editorial-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-editorial"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center shrink-0">
                  <LayoutDashboard className="w-7 h-7 text-brand-ink" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-brand-ink">
                      {tFeature('featuredTitle')}
                    </h3>
                    <ArrowRight className="w-5 h-5 text-brand-ink shrink-0" />
                  </div>
                  <p className="text-sm sm:text-base text-brand-ink/80 mt-1 max-w-3xl">
                    {tFeature('featuredDesc')}
                  </p>
                </div>
              </div>
            </Link>

            {/* Row of 4 Connected Core Journey Bento Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  title: tFeature('resumeTitle'),
                  desc: tFeature('resumeDesc'),
                  href: isAuthenticated ? ROUTES.app.resume.home : ROUTES.auth.login,
                  icon: FileText,
                  bg: 'bg-[#FDE68A]',
                },
                {
                  title: tFeature('arenaTitle'),
                  desc: tFeature('arenaDesc'),
                  href: isAuthenticated ? ROUTES.app.practice.home : ROUTES.auth.login,
                  icon: Terminal,
                  bg: 'bg-[#A7F3D0]',
                },
                {
                  title: tFeature('portfolioTitle'),
                  desc: tFeature('portfolioDesc'),
                  href: isAuthenticated ? ROUTES.app.skillProof.home : ROUTES.auth.login,
                  icon: Award,
                  bg: 'bg-[#FBCFE8]',
                },
                {
                  title: tFeature('learningTitle'),
                  desc: tFeature('learningDesc'),
                  href: isAuthenticated ? ROUTES.app.learning.home : ROUTES.public.resources,
                  icon: BookOpen,
                  bg: 'bg-brand-cream/85',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.href + card.title}
                    href={card.href}
                    className={`${card.bg} rounded-3xl border border-slate-900/10 p-6 shadow-editorial-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-editorial flex flex-col justify-between gap-4`}
                  >
                    <div>
                      <div className="w-11 h-11 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-4">
                        <Icon className="w-5 h-5 text-brand-ink" />
                      </div>
                      <h4 className="font-display text-lg font-bold text-brand-ink">{card.title}</h4>
                      <p className="text-xs sm:text-sm text-brand-ink/80 mt-1.5 leading-relaxed">{card.desc}</p>
                    </div>
                    <span className="text-xs font-bold text-brand-ink inline-flex items-center gap-1">
                      {tCommon('openSection')} <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Additional Portal Sections Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  title: tFeature('careerDiscoveryTitle'),
                  desc: tFeature('careerDiscoveryDesc'),
                  href: isAuthenticated ? ROUTES.app.career.discover : ROUTES.public.careers,
                  icon: Compass,
                  bg: 'bg-[#FDE68A]/75',
                },
                {
                  title: tFeature('skillGapTitle'),
                  desc: tFeature('skillGapDesc'),
                  href: isAuthenticated ? ROUTES.app.skills.analysis : ROUTES.auth.login,
                  icon: BarChart3,
                  bg: 'bg-[#A7F3D0]/75',
                },
                {
                  title: tFeature('interviewTitle'),
                  desc: tFeature('interviewDesc'),
                  href: isAuthenticated ? ROUTES.app.interview.mock : ROUTES.auth.login,
                  icon: Mic,
                  bg: 'bg-[#FBCFE8]/80',
                },
                {
                  title: tFeature('jobMatchesTitle'),
                  desc: tFeature('jobMatchesDesc'),
                  href: isAuthenticated ? ROUTES.app.resume.jobMatch : ROUTES.auth.login,
                  icon: ShieldCheck,
                  bg: 'bg-brand-cream/85',
                },
                {
                  title: tFeature('jobsInternshipsTitle'),
                  desc: tFeature('jobsInternshipsDesc'),
                  href: isAuthenticated ? ROUTES.app.opportunities.jobs : ROUTES.auth.login,
                  icon: Briefcase,
                  bg: 'bg-[#FDE68A]/75',
                },
                {
                  title: tFeature('trackerTitle'),
                  desc: tFeature('trackerDesc'),
                  href: isAuthenticated ? ROUTES.app.applications.home : ROUTES.auth.login,
                  icon: FolderGit2,
                  bg: 'bg-[#A7F3D0]/75',
                },
                {
                  title: tFeature('coachTitle'),
                  desc: tFeature('coachDesc'),
                  href: isAuthenticated ? ROUTES.app.coach : ROUTES.auth.login,
                  icon: Sparkles,
                  bg: 'bg-[#FBCFE8]/80',
                },
                {
                  title: tFeature('profileSettingsTitle'),
                  desc: tFeature('profileSettingsDesc'),
                  href: isAuthenticated ? ROUTES.app.settings : ROUTES.auth.login,
                  icon: Settings,
                  bg: 'bg-brand-cream/85',
                },
              ].map((sec) => {
                const Icon = sec.icon;
                return (
                  <Link
                    key={sec.href + sec.title}
                    href={sec.href}
                    className={`${sec.bg} rounded-3xl border border-slate-900/10 p-5 shadow-editorial-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-editorial flex flex-col justify-between gap-3`}
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center mb-3">
                        <Icon className="w-4 h-4 text-brand-ink" />
                      </div>
                      <h4 className="font-display text-base font-bold text-brand-ink">{sec.title}</h4>
                      <p className="text-xs text-brand-ink/75 mt-1 leading-relaxed">{sec.desc}</p>
                    </div>
                    <span className="text-[11px] font-bold text-brand-orange inline-flex items-center gap-1">
                      {tCommon('explore')} <ArrowRight className="w-3 h-3" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ====================================================================
            CALL TO ACTION
        ==================================================================== */}
        <section className="px-3 sm:px-6 lg:px-8 pb-6">
          <div className="max-w-7xl mx-auto rounded-[28px] bg-brand-ink text-white shadow-editorial-lg py-16 sm:py-20 px-6 sm:px-12 text-center flex flex-col items-center">
            <span className="editorial-badge bg-brand-pink text-brand-ink mb-4">
              {tHome('ctaSectionBadge')}
            </span>
            <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white mb-6">
              {tHome('ctaSectionHeading1')} <br />
              <span className="text-brand-yellow">{tHome('ctaSectionHeading2')}</span>
            </h2>
            <p className="text-base sm:text-xl text-white/80 max-w-2xl mb-10 font-normal leading-relaxed">
              {tHome('ctaSectionDescription')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 w-full justify-center max-w-md">
              <Link href={journeyHref} className="w-full">
                <Button variant="primary" size="lg" fullWidth>
                  {isAuthenticated ? tHome('ctaDashboard') : tHome('ctaSectionStart')}
                </Button>
              </Link>
              <Link href="/how-it-works" className="w-full">
                <Button variant="outline" size="lg" fullWidth className="bg-white/10 text-white border-white/25 hover:bg-white/20 hover:text-white">
                  {tHome('ctaSectionBlueprint')}
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-white/75 backdrop-blur-md border-t border-slate-900/10 py-10 px-4 sm:px-6 lg:px-8 mt-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-brand-orange flex items-center justify-center font-display text-white text-base shadow-sm">
              L2H
            </div>
            <span className="font-display text-xl tracking-tight text-brand-ink">
              LEARN-2-HIRE 2.0
            </span>
          </div>
          <div className="text-xs text-brand-ink/70 font-medium text-center md:text-right">
            {tHome('footerTagline')}
          </div>
        </div>
      </footer>
    </div>
  );
}
