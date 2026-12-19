'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  BarChart3,
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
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
import {
  StaggeredMenu,
  type StaggeredMenuGroup,
  type StaggeredMenuItem,
  type StaggeredMenuSocialItem,
} from '@/components/reactbits/staggered-menu';

export const EditorialNav: React.FC = () => {
  const pathname = usePathname();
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

  const guestMenuItems: StaggeredMenuItem[] = [
    { label: 'Home', ariaLabel: 'Go to home page', link: ROUTES.public.home },
    { label: 'How It Works', ariaLabel: 'See how Learn2Hire works', link: ROUTES.public.howItWorks },
    { label: 'Careers Atlas', ariaLabel: 'Browse careers atlas', link: ROUTES.public.careers },
    { label: 'Free Curricula', ariaLabel: 'Explore free learning curricula', link: ROUTES.public.resources },
    { label: 'About & Ethics', ariaLabel: 'Read about AI ethics', link: ROUTES.public.about },
    { label: 'Sign In', ariaLabel: 'Sign in to your account', link: ROUTES.auth.login },
    { label: 'Get Started', ariaLabel: 'Create a free account', link: ROUTES.auth.signup },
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
      title: 'OVERVIEW',
      defaultOpen: true,
      items: [
        {
          label: 'Career Dashboard',
          ariaLabel: 'Open Career Dashboard',
          link: ROUTES.app.dashboard,
          icon: <LayoutDashboard className="w-4 h-4" />,
          isActive: pathname === ROUTES.app.dashboard,
        },
        {
          label: 'Career Progress & Readiness',
          ariaLabel: 'Open Career Progress and Readiness',
          link: ROUTES.app.analytics.home,
          icon: <BarChart3 className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.analytics.home)),
        },
      ],
    },
    {
      id: 'my-career',
      title: 'MY CAREER',
      defaultOpen: true,
      items: [
        {
          label: 'Resume & Skills',
          ariaLabel: 'Upload resume and confirm extracted skills',
          link: ROUTES.app.resume.home,
          icon: <FileText className="w-4 h-4" />,
          isActive: isResumeSkillsActive,
        },
        {
          label: 'Career Paths',
          ariaLabel: 'Explore suitable career roles',
          link: ROUTES.app.career.recommended,
          icon: <Compass className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith('/app/career')),
        },
        {
          label: 'Skill Gaps',
          ariaLabel: 'Analyze role-specific skill gaps',
          link: ROUTES.app.skills.analysis,
          icon: <TrendingUp className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.skills.analysis)),
        },
        {
          label: 'My Learning Roadmap',
          ariaLabel: 'Open personalized learning roadmap',
          link: ROUTES.app.learning.roadmap,
          icon: <Map className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.learning.roadmap)),
        },
      ],
    },
    {
      id: 'learn-prove',
      title: 'LEARN & PROVE',
      defaultOpen: true,
      items: [
        {
          label: 'Learning Hub',
          ariaLabel: 'Study missing skills and coding topics',
          link: ROUTES.app.learning.home,
          icon: <BookOpen className="w-4 h-4" />,
          isActive: isLearningHubActive,
        },
        {
          label: 'Coding Arena',
          ariaLabel: 'Practice sequential coding challenges',
          link: ROUTES.app.practice.home,
          icon: <Terminal className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.practice.home)),
        },
        {
          label: 'Verified Portfolio',
          ariaLabel: 'View earned verified skill badges',
          link: ROUTES.app.skillProof.home,
          icon: <Award className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.skillProof.home)),
        },
      ],
    },
    {
      id: 'get-hired',
      title: 'GET HIRED',
      defaultOpen: true,
      items: [
        {
          label: 'Interview Prep',
          ariaLabel: 'Practice role-specific mock interviews',
          link: ROUTES.app.interview.home,
          icon: <Mic className="w-4 h-4" />,
          isActive: isInterviewPrepActive,
        },
        {
          label: 'Interview Performance',
          ariaLabel: 'Review interview scores and history',
          link: ROUTES.app.interview.history,
          icon: <LineChart className="w-4 h-4" />,
          isActive: isInterviewPerformanceActive,
        },
        {
          label: 'Job Matches',
          ariaLabel: 'Compare resume and verified skills against jobs',
          link: ROUTES.app.resume.jobMatch,
          icon: <Target className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.resume.jobMatch)),
        },
        {
          label: 'Job Openings',
          ariaLabel: 'Browse current job openings',
          link: ROUTES.app.opportunities.jobs,
          icon: <Briefcase className="w-4 h-4" />,
          isActive:
            pathname === ROUTES.app.opportunities.home ||
            Boolean(pathname?.startsWith(ROUTES.app.opportunities.jobs)),
        },
        {
          label: 'Internships',
          ariaLabel: 'Browse internship openings',
          link: ROUTES.app.opportunities.internships,
          icon: <Layers className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.opportunities.internships)),
        },
        {
          label: 'Saved Opportunities',
          ariaLabel: 'View saved jobs and internships',
          link: ROUTES.app.opportunities.saved,
          icon: <Bookmark className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.opportunities.saved)),
        },
        {
          label: 'Application Tracker',
          ariaLabel: 'Track job applications and interview dates',
          link: ROUTES.app.applications.home,
          icon: <Kanban className="w-4 h-4" />,
          isActive: Boolean(pathname?.startsWith(ROUTES.app.applications.home)),
        },
      ],
    },
    {
      id: 'account',
      title: 'ACCOUNT',
      defaultOpen: true,
      items: [
        {
          label: 'My Profile',
          ariaLabel: 'Open My Profile',
          link: ROUTES.app.profile,
          icon: <User className="w-4 h-4" />,
          isActive: pathname === ROUTES.app.profile,
        },
        {
          label: 'Notifications',
          ariaLabel: 'Open Notifications',
          link: ROUTES.app.notifications,
          icon: <Bell className="w-4 h-4" />,
          isActive: pathname === ROUTES.app.notifications,
          badgeCount: unreadCount,
        },
        {
          label: 'Settings',
          ariaLabel: 'Open Settings',
          link: ROUTES.app.settings,
          icon: <Settings className="w-4 h-4" />,
          isActive: pathname === ROUTES.app.settings,
        },
        {
          label: 'Log Out',
          ariaLabel: 'Sign out of your account',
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
    ? [{ label: 'AI Career Coach', link: ROUTES.app.coach }]
    : [
        { label: 'Contact', link: ROUTES.public.contact },
        { label: 'Ethics', link: ROUTES.public.ethics },
        { label: 'Sign In', link: ROUTES.auth.login },
      ];

  const displayName = mounted && state.user.name ? state.user.name : 'Candidate';
  const displayEmail = mounted && state.user.email ? state.user.email : '';
  const avatarUrl = mounted && state.user.avatarUrl ? state.user.avatarUrl : '';

  const headerExtras = isAuthenticated ? (
    <div className="hidden sm:flex items-center gap-2">
      <Link
        href={ROUTES.app.career.goals}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-cream/80 border border-slate-900/10 text-xs font-semibold text-brand-ink hover:bg-brand-pink/30 transition-colors max-w-[180px]"
        title="Target Career Goal"
      >
        <Target className="w-3.5 h-3.5 text-brand-orange shrink-0" />
        <span className="truncate">{currentRole?.title || 'Select Goal'}</span>
      </Link>

      <Link
        href={ROUTES.app.analytics.home}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-yellow/60 border border-slate-900/10 text-xs font-bold text-brand-ink hover:bg-brand-yellow transition-colors shrink-0"
        title="Career Progress & Readiness"
      >
        <Award className="w-3.5 h-3.5 text-brand-ink shrink-0" />
        <span>{state.assessmentScore !== undefined && state.assessmentScore > 0 ? `${state.readinessScore}%` : 'Readiness'}</span>
      </Link>

      <Link
        href={ROUTES.app.notifications}
        className="relative p-2 rounded-full bg-white border border-slate-900/10 text-brand-ink hover:text-brand-orange transition-colors shadow-sm shrink-0"
        aria-label="Notifications"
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
        aria-label="Settings"
      >
        <Settings className="w-4 h-4" />
      </Link>
    </div>
  ) : undefined;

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
        brandSubtitle={isAuthenticated ? 'Signed In · Workspace Active' : 'Full-Stack Career System'}
        headerExtras={headerExtras}
        panelHeader={panelHeader}
      />
    </>
  );
};
