'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import {
  LayoutDashboard,
  Compass,
  TrendingUp,
  BookOpen,
  Terminal,
  Mic,
  FileText,
  Briefcase,
  Layers,
  Kanban,
  BarChart3,
  Bell,
  User,
  Settings,
  LogOut,
  Target,
  Award,
  Map,
  Bookmark,
  LineChart,
  Calendar,
} from 'lucide-react';
import { ROUTES } from '@/lib/routes';
import { useCandidateState } from '@/lib/data/state-store';
import { NotificationStore } from '@/lib/notifications';
import { UserProfileSidebar, type NavGroup } from '@/components/ui/menu';
import { useSidebar } from './sidebar-context';

export const PortalSidebar: React.FC = () => {
  const pathname = usePathname();
  const tNav = useTranslations('Navigation');
  const tCommon = useTranslations('Common');
  const { state, signOut } = useCandidateState();
  const { close } = useSidebar();
  const [mounted, setMounted] = React.useState(false);
  const [unreadCount, setUnreadCount] = React.useState(0);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    setUnreadCount(NotificationStore.getUnreadCount());
  }, [pathname]);

  const user = {
    name: mounted && state.user.name ? state.user.name : tCommon('candidate'),
    email: mounted && state.user.email ? state.user.email : '',
    avatarUrl: mounted && state.user.avatarUrl ? state.user.avatarUrl : '',
  };

  const isResumeSkillsActive =
    pathname === ROUTES.app.resume.home ||
    (pathname?.startsWith('/app/resume/') && !pathname?.startsWith(ROUTES.app.resume.jobMatch));

  const isLearningHubActive =
    pathname === ROUTES.app.learning.home ||
    (pathname?.startsWith('/app/learning/') && !pathname?.startsWith(ROUTES.app.learning.roadmap));

  const isInterviewPerformanceActive =
    pathname?.startsWith(ROUTES.app.interview.history) ||
    Boolean(pathname?.match(/^\/app\/interview\/[^/]+\/results/));

  const isInterviewPrepActive =
    Boolean(pathname?.startsWith(ROUTES.app.interview.home)) && !isInterviewPerformanceActive;

  const navGroups: NavGroup[] = [
    {
      id: 'overview',
      title: tNav('groupOverview'),
      defaultOpen: true,
      items: [
        {
          label: tNav('careerDashboard'),
          href: ROUTES.app.dashboard,
          icon: <LayoutDashboard className="h-full w-full" />,
          isActive: pathname === ROUTES.app.dashboard,
        },
        {
          label: tNav('careerProgress'),
          href: ROUTES.app.analytics.home,
          icon: <BarChart3 className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.analytics.home),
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
          href: ROUTES.app.resume.home,
          icon: <FileText className="h-full w-full" />,
          isActive: isResumeSkillsActive,
        },
        {
          label: tNav('careerPaths'),
          href: ROUTES.app.career.recommended,
          icon: <Compass className="h-full w-full" />,
          isActive: pathname?.startsWith('/app/career'),
        },
        {
          label: tNav('skillGaps'),
          href: ROUTES.app.skills.analysis,
          icon: <TrendingUp className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.skills.analysis),
        },
        {
          label: tNav('myLearningRoadmap'),
          href: ROUTES.app.learning.roadmap,
          icon: <Map className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.learning.roadmap),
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
          href: ROUTES.app.learning.home,
          icon: <BookOpen className="h-full w-full" />,
          isActive: isLearningHubActive,
        },
        {
          label: tNav('codingArena'),
          href: ROUTES.app.practice.home,
          icon: <Terminal className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.practice.home),
        },
        {
          label: tNav('verifiedPortfolio'),
          href: ROUTES.app.skillProof.home,
          icon: <Award className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.skillProof.home),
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
          href: ROUTES.app.interview.home,
          icon: <Mic className="h-full w-full" />,
          isActive: isInterviewPrepActive,
        },
        {
          label: tNav('interviewPerformance'),
          href: ROUTES.app.interview.history,
          icon: <LineChart className="h-full w-full" />,
          isActive: isInterviewPerformanceActive,
        },
        {
          label: tNav('jobMatches'),
          href: ROUTES.app.resume.jobMatch,
          icon: <Target className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.resume.jobMatch),
        },
        {
          label: tNav('jobOpenings'),
          href: ROUTES.app.opportunities.jobs,
          icon: <Briefcase className="h-full w-full" />,
          isActive:
            pathname === ROUTES.app.opportunities.home ||
            pathname?.startsWith(ROUTES.app.opportunities.jobs),
        },
        {
          label: tNav('internships'),
          href: ROUTES.app.opportunities.internships,
          icon: <Layers className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.opportunities.internships),
        },
        {
          label: tNav('savedOpportunities'),
          href: ROUTES.app.opportunities.saved,
          icon: <Bookmark className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.opportunities.saved),
        },
        {
          label: tNav('applicationTracker'),
          href: ROUTES.app.applications.home,
          icon: <Kanban className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.applications.home),
        },
        {
          label: tNav('events'),
          href: ROUTES.app.events,
          icon: <Calendar className="h-full w-full" />,
          isActive: pathname?.startsWith(ROUTES.app.events),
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
          href: ROUTES.app.profile,
          icon: <User className="h-full w-full" />,
          isActive: pathname === ROUTES.app.profile,
        },
        {
          label: tNav('notifications'),
          href: ROUTES.app.notifications,
          icon: <Bell className="h-full w-full" />,
          isActive: pathname === ROUTES.app.notifications,
          badgeCount: unreadCount,
        },
        {
          label: tNav('settings'),
          href: ROUTES.app.settings,
          icon: <Settings className="h-full w-full" />,
          isActive: pathname === ROUTES.app.settings,
        },
      ],
    },
  ];

  const logoutItem = {
    label: tNav('logOut'),
    icon: <LogOut className="h-full w-full" />,
    onClick: () => signOut(),
  };

  return (
    <UserProfileSidebar
      user={user}
      navGroups={navGroups}
      logoutItem={logoutItem}
      onClose={close}
      className="h-full w-full rounded-none border-y-0 border-l-0 border-r border-slate-900/10 bg-white/80 backdrop-blur-md shadow-none max-w-none"
    />
  );
};
