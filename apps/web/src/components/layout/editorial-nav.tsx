'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Award, Bell, LogOut, Settings, Target } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { NotificationStore } from '@/lib/notifications';
import { ROUTES } from '@/lib/routes';
import { StaggeredMenu, type StaggeredMenuItem, type StaggeredMenuSocialItem } from '@/components/reactbits/staggered-menu';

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
        const { data: { user } } = await supabase.auth.getUser();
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

  const authenticatedMenuItems: StaggeredMenuItem[] = [
    { label: 'Home Overview', ariaLabel: 'Go to homepage', link: ROUTES.public.home },
    { label: 'Dashboard', ariaLabel: 'Open your dashboard', link: ROUTES.app.dashboard },
    { label: 'Career Discovery', ariaLabel: 'Explore career roles', link: ROUTES.app.career.discover },
    { label: 'Career Goals', ariaLabel: 'Manage your target career goal', link: ROUTES.app.career.goals },
    { label: 'Skill Analysis', ariaLabel: 'Analyze skill gaps', link: ROUTES.app.skills.analysis },
    { label: 'Assessments', ariaLabel: 'Take skill assessments', link: ROUTES.app.assessments.home },
    { label: 'Learning Hub', ariaLabel: 'Study open learning roadmaps', link: ROUTES.app.learning.home },
    { label: 'Practice Arena', ariaLabel: 'Practice coding and SQL', link: ROUTES.app.practice.home },
    { label: 'Projects & Proof', ariaLabel: 'Build portfolio projects', link: ROUTES.app.projects.home },
    { label: 'Interview Simulator', ariaLabel: 'Practice mock interviews', link: ROUTES.app.interview.home },
    { label: 'Resume & ATS', ariaLabel: 'Manage resumes', link: ROUTES.app.resume.home },
    { label: 'Jobs & Opportunities', ariaLabel: 'Browse job opportunities', link: ROUTES.app.opportunities.jobs },
    { label: 'Internships', ariaLabel: 'Browse internships', link: ROUTES.app.opportunities.internships },
    { label: 'Application Tracker', ariaLabel: 'Track job applications', link: ROUTES.app.applications.home },
    { label: 'Improvement Loop', ariaLabel: 'Turn feedback into practice', link: ROUTES.app.improve.home },
    { label: 'Analytics Cockpit', ariaLabel: 'View progress analytics', link: ROUTES.app.analytics.home },
    { label: 'AI Career Coach', ariaLabel: 'Open AI Career Coach', link: ROUTES.app.coach },
    { label: 'Leaderboard', ariaLabel: 'View community leaderboard', link: ROUTES.app.leaderboard },
    { label: 'Profile', ariaLabel: 'Edit your profile', link: ROUTES.app.profile },
    { label: 'Settings', ariaLabel: 'Open account settings', link: ROUTES.app.settings },
  ];

  const socialItems: StaggeredMenuSocialItem[] = isAuthenticated
    ? [
        { label: 'All Home Sections', link: '/#workspace' },
        { label: 'Notifications', link: ROUTES.app.notifications },
        { label: 'System Diagnostics', link: ROUTES.app.validation },
        { label: 'Contact', link: ROUTES.public.contact },
      ]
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
        href={ROUTES.app.skills.analysis}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-yellow/60 border border-slate-900/10 text-xs font-bold text-brand-ink hover:bg-brand-yellow transition-colors shrink-0"
        title="Readiness Score"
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
        items={isAuthenticated ? authenticatedMenuItems : guestMenuItems}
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
        footerAction={
          isAuthenticated ? (
            <button
              type="button"
              onClick={async () => {
                await signOut();
                setIsAuthenticated(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-brand-blush/65 text-xs font-bold text-brand-ink border border-slate-900/10 hover:bg-brand-pink transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          ) : undefined
        }
      />
    </>
  );
};
