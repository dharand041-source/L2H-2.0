'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import {
  Award,
  BarChart3,
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  Compass,
  FileText,
  Kanban,
  Layers,
  LayoutDashboard,
  LineChart,
  LogOut,
  Map,
  Mic,
  Settings,
  Target,
  Terminal,
  TrendingUp,
  User,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { NotificationStore } from '@/lib/notifications';
import { ROUTES } from '@/lib/routes';
import { LanguageSelector } from '@/components/layout/language-selector';
import {
  StaggeredMenu,
  type StaggeredMenuGroup,
  type StaggeredMenuItem,
  type StaggeredMenuSocialItem,
} from '@/components/reactbits/staggered-menu';

export const EditorialNav: React.FC = () => {
  const pathname = usePathname();
  const tNav = useTranslations('Navigation');
  const tCommon = useTranslations('Common');
  const { state, signOut } = useCandidateState();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [mounted, setMounted] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const currentRole = getCareerBySlug(state.targetCareerSlug);

  useEffect(() => {
    setMounted(true);
    setUnreadCount(NotificationStore.getUnreadCount());
  }, [pathname]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let isMounted = true;
    async function checkAuth() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (isMounted) {
          setIsAuthenticated(Boolean(session?.user));
        }
      } catch {}
    }
    checkAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        setIsAuthenticated(Boolean(session?.user));
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const guestMenuItems: StaggeredMenuItem[] = [
    { label: tNav('home'), ariaLabel: tNav('home'), link: ROUTES.public.home },
    { label: tNav('howItWorks'), ariaLabel: tNav('howItWorks'), link: ROUTES.public.howItWorks },
    { label: tNav('careersAtlas'), ariaLabel: tNav('careersAtlas'), link: ROUTES.public.careers },
    { label: tNav('freeCurricula'), ariaLabel: tNav('freeCurricula'), link: ROUTES.public.resources },
    { label: tNav('aboutEthics'), ariaLabel: tNav('aboutEthics'), link: ROUTES.public.about },
    { label: tNav('signIn'), ariaLabel: tNav('signIn'), link: ROUTES.auth.login },
    { label: tNav('getStarted'), ariaLabel: tNav('getStarted'), link: ROUTES.auth.signup },
  ];

  const isResumeSkillsActive =
    pathname === ROUTES.app.resume.home ||
    (Boolean(pathname?.startsWith('/app/resume/')) && !pathname?.startsWith(ROUTES.app.resume.jobMatch));

  const isLearningHubActive =
    pathname === ROUTES.app.learning.home ||
    (Boolean(pathname?.startsWith('/app/learning/')) && !pathname?.startsWith(ROUTES.app.learning.roadmap));

  const isInterviewPerformanceActive =
    Boolean(pathname?.startsWith(ROUTES.app.interview.history)) ||
    Boolean(pathname?.match(/^\/app\/interview\/[^/]+\/results/));

  const isInterviewPrepActive =
    Boolean(pathname?.startsWith(ROUTES.app.interview.home)) && !isInterviewPerformanceActive;

  const authenticatedGroups: StaggeredMenuGroup[] = [
    {
      id: 'overview',
      title: tNav('groupOverview'),
      defaultOpen: true,
      items: [
        {
          label: tNav('careerDashboard'),
          ariaLabel: tNav('careerDashboard'),
          link: ROUTES.app.dashboard,
          icon: <LayoutDashboard className="w-4 h-4" />,
          isActive: pathname === ROUTES.app.dashboard,
        },
        {
          label: tNav('careerProgress'),
          ariaLabel: tNav('careerProgress'),
          link: ROUTES.app.analytics.home,
          icon: <BarChart3 className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.analytics.home)),
        },
      ],
    },
    {
      id: 'my-career',
      title: tNav('groupMyCareer'),
      defaultOpen: true,
      items: [
        {
          label: tNav('resumeSkills'),
          ariaLabel: tNav('resumeSkills'),
          link: ROUTES.app.resume.home,
          icon: <FileText className="w-4 h-4" />,
          isActive: isResumeSkillsActive,
        },
        {
          label: tNav('careerPaths'),
          ariaLabel: tNav('careerPaths'),
          link: ROUTES.app.career.recommended,
          icon: <Compass className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith('/app/career')),
        },
        {
          label: tNav('skillGaps'),
          ariaLabel: tNav('skillGaps'),
          link: ROUTES.app.skills.analysis,
          icon: <TrendingUp className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.skills.analysis)),
        },
        {
          label: tNav('myLearningRoadmap'),
          ariaLabel: tNav('myLearningRoadmap'),
          link: ROUTES.app.learning.roadmap,
          icon: <Map className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.learning.roadmap)),
        },
      ],
    },
    {
      id: 'learn-prove',
      title: tNav('groupLearnProve'),
      defaultOpen: true,
      items: [
        {
          label: tNav('learningHub'),
          ariaLabel: tNav('learningHub'),
          link: ROUTES.app.learning.home,
          icon: <BookOpen className="w-4 h-4" />,
          isActive: isLearningHubActive,
        },
        {
          label: tNav('codingArena'),
          ariaLabel: tNav('codingArena'),
          link: ROUTES.app.practice.home,
          icon: <Terminal className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.practice.home)),
        },
        {
          label: tNav('verifiedPortfolio'),
          ariaLabel: tNav('verifiedPortfolio'),
          link: ROUTES.app.skillProof.home,
          icon: <Award className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.skillProof.home)),
        },
      ],
    },
    {
      id: 'get-hired',
      title: tNav('groupGetHired'),
      defaultOpen: true,
      items: [
        {
          label: tNav('interviewPrep'),
          ariaLabel: tNav('interviewPrep'),
          link: ROUTES.app.interview.home,
          icon: <Mic className="w-4 h-4" />,
          isActive: isInterviewPrepActive,
        },
        {
          label: tNav('interviewPerformance'),
          ariaLabel: tNav('interviewPerformance'),
          link: ROUTES.app.interview.history,
          icon: <LineChart className="w-4 h-4" />,
          isActive: isInterviewPerformanceActive,
        },
        {
          label: tNav('jobMatches'),
          ariaLabel: tNav('jobMatches'),
          link: ROUTES.app.resume.jobMatch,
          icon: <Target className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.resume.jobMatch)),
        },
        {
          label: tNav('jobOpenings'),
          ariaLabel: tNav('jobOpenings'),
          link: ROUTES.app.opportunities.jobs,
          icon: <Briefcase className="w-4 h-4" />,
          isActive:
            pathname === ROUTES.app.opportunities.home ||
            Boolean(pathname?.startsWith(ROUTES.app.opportunities.jobs)),
        },
        {
          label: tNav('internships'),
          ariaLabel: tNav('internships'),
          link: ROUTES.app.opportunities.internships,
          icon: <Layers className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.opportunities.internships)),
        },
        {
          label: tNav('savedOpportunities'),
          ariaLabel: tNav('savedOpportunities'),
          link: ROUTES.app.opportunities.saved,
          icon: <Bookmark className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.opportunities.saved)),
        },
        {
          label: tNav('applicationTracker'),
          ariaLabel: tNav('applicationTracker'),
          link: ROUTES.app.applications.home,
          icon: <Kanban className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.applications.home)),
        },
        {
          label: tNav('events'),
          ariaLabel: tNav('events'),
          link: ROUTES.app.events,
          icon: <Calendar className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.events)),
        },
      ],
    },
    {
      id: 'account',
      title: tNav('groupAccount'),
      defaultOpen: true,
      items: [
        {
          label: tNav('myProfile'),
          ariaLabel: tNav('myProfile'),
          link: ROUTES.app.profile,
          icon: <User className="w-4 h-4" />,
          isActive: pathname === ROUTES.app.profile,
        },
        {
          label: tNav('notifications'),
          ariaLabel: tNav('notifications'),
          link: ROUTES.app.notifications,
          icon: <Bell className="w-4 h-4" />,
          isActive: pathname === ROUTES.app.notifications,
          badgeCount: unreadCount,
        },
        {
          label: tNav('settings'),
          ariaLabel: tNav('settings'),
          link: ROUTES.app.settings,
          icon: <Settings className="w-4 h-4" />,
          isActive: pathname === ROUTES.app.settings,
        },
        {
          label: tNav('logOut'),
          ariaLabel: tNav('logOut'),
          link: ROUTES.auth.login,
          icon: <LogOut className="w-4 h-4" />,
          onClick: async () => {
            await signOut();
            setIsAuthenticated(false);
          },
        },
      ],
    },
  ];

  const socialItems: StaggeredMenuSocialItem[] = isAuthenticated
    ? [{ label: tNav('aiCareerCoach'), link: ROUTES.app.coach }]
    : [
        { label: tNav('contact'), link: ROUTES.public.contact },
        { label: tNav('ethics'), link: ROUTES.public.ethics },
        { label: tNav('signIn'), link: ROUTES.auth.login },
      ];

  const displayName = mounted && state.user.name ? state.user.name : tCommon('candidate');
  const displayEmail = mounted && state.user.email ? state.user.email : '';
  const avatarUrl = mounted && state.user.avatarUrl ? state.user.avatarUrl : '';

  const headerExtras = (
    <div className="flex items-center gap-2">
      <LanguageSelector compact />
      {isAuthenticated && (
        <div className="hidden sm:flex items-center gap-2">
          <Link
            href={ROUTES.app.career.goals}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-cream/80 border border-slate-900/10 text-xs font-semibold text-brand-ink hover:bg-brand-pink/30 transition-colors max-w-[180px]"
            title={tNav('targetCareerGoal')}
          >
            <Target className="w-3.5 h-3.5 text-brand-orange shrink-0" />
            <span className="truncate">{currentRole?.title || tNav('selectGoal')}</span>
          </Link>

          <Link
            href={ROUTES.app.analytics.home}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-yellow/60 border border-slate-900/10 text-xs font-bold text-brand-ink hover:bg-brand-yellow transition-colors shrink-0"
            title={tNav('careerProgress')}
          >
            <Award className="w-3.5 h-3.5 text-brand-ink shrink-0" />
            <span>
              {state.assessmentScore !== undefined && state.assessmentScore > 0
                ? `${state.readinessScore}%`
                : tNav('readiness')}
            </span>
          </Link>

          <Link
            href={ROUTES.app.notifications}
            className="relative p-2 rounded-full bg-white border border-slate-900/10 text-brand-ink hover:text-brand-orange transition-colors shadow-sm shrink-0"
            aria-label={tNav('notifications')}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 bg-brand-rose text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </Link>

          <Link
            href={ROUTES.app.settings}
            className="p-2 rounded-full bg-white border border-slate-900/10 text-brand-ink hover:text-brand-orange transition-colors shadow-sm shrink-0"
            aria-label={tNav('settings')}
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );

  const panelHeader = isAuthenticated ? (
    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-brand-cream/70 border border-slate-900/10">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={displayName}
          className="w-10 h-10 rounded-full object-cover border border-slate-900/10 shrink-0"
        />
      ) : (
        <div className="w-10 h-10 rounded-full bg-brand-orange text-white font-display flex items-center justify-center text-sm shrink-0">
          {displayName.charAt(0).toUpperCase()}
        </div>
      )}
      <div className="min-w-0">
        <div className="font-bold text-sm text-brand-ink truncate">{displayName}</div>
        {displayEmail && <div className="text-xs text-brand-ink/60 truncate">{displayEmail}</div>}
      </div>
    </div>
  ) : undefined;

  const panelLanguageFooter = (
    <div className="pt-2 border-t border-slate-900/10 flex items-center justify-between">
      <LanguageSelector />
    </div>
  );

  return (
    <>
      <div className="h-[72px] w-full shrink-0" aria-hidden="true" />
      <StaggeredMenu
        position="right"
        isFixed={true}
        items={isAuthenticated ? undefined : guestMenuItems}
        groups={isAuthenticated ? authenticatedGroups : undefined}
        socialItems={socialItems}
        displaySocials={true}
        displayItemNumbering={true}
        menuButtonColor="#1E293B"
        openMenuButtonColor="#1E293B"
        changeMenuColorOnOpen={true}
        colors={['#F9A8D4', '#A7F3D0', '#4F46E5']}
        accentColor="#4F46E5"
        brandTitle="LEARN-2-HIRE"
        brandSubtitle={isAuthenticated ? tNav('brandSubtitleSignedIn') : tNav('brandSubtitleGuest')}
        headerExtras={headerExtras}
        panelHeader={panelHeader}
        footerAction={panelLanguageFooter}
      />
    </>
  );
};
