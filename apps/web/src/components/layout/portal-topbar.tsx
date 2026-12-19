'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { Bell, Settings, Target, ChevronRight, Award, Check, AlertTriangle, X } from 'lucide-react';
import { LanguageSelector } from './language-selector';
import { ROUTES } from '@/lib/routes';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { CareerRolePicker } from '@/components/career/career-role-picker';
import { NotificationStore } from '@/lib/notifications';
import { useSidebar } from './sidebar-context';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export const PortalTopbar: React.FC = () => {
  const { state, setTargetRole } = useCandidateState();
  const { isOpen, toggle } = useSidebar();
  const pathname = usePathname();
  const tNav = useTranslations('Navigation');
  const tCommon = useTranslations('Common');
  const currentRole = getCareerBySlug(state.targetCareerSlug);

  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [draftRoleSlug, setDraftRoleSlug] = useState<string>('');
  const [pendingRoleSlug, setPendingRoleSlug] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    setUnreadNotifications(NotificationStore.getUnreadCount());
  }, [pathname]);

  const isAssessmentPage = pathname?.includes('/assessments');

  const handleSelectRole = (slug: string) => {
    if (slug === state.targetCareerSlug) {
      setIsSwitcherOpen(false);
      return;
    }

    if (isAssessmentPage) {
      setPendingRoleSlug(slug);
      setShowConfirmModal(true);
      return;
    }

    setTargetRole(slug);
    setIsSwitcherOpen(false);
  };

  const handleConfirmChange = async () => {
    if (pendingRoleSlug) {
      await setTargetRole(pendingRoleSlug);
      setPendingRoleSlug(null);
    }
    setShowConfirmModal(false);
    setIsSwitcherOpen(false);
  };

  const handleCancelChange = () => {
    setPendingRoleSlug(null);
    setShowConfirmModal(false);
  };

  const targetRoleTitle = pendingRoleSlug ? getCareerBySlug(pendingRoleSlug)?.title : '';

  return (
    <>
      <header className="h-16 border-b border-slate-900/10 bg-white/75 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between shrink-0 gap-2 sm:gap-3">
        {/* Left controls: Sidebar toggle & Target Career Status */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          {/* Sidebar Toggle Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggle();
            }}
            className="inline-flex items-center justify-center p-1.5 sm:p-2 rounded-xl bg-white border border-slate-900/10 shadow-editorial-sm text-brand-ink hover:text-brand-orange hover:bg-brand-yellow/30 transition-all cursor-pointer shrink-0"
            title={isOpen ? tNav('hideSidebarTitle') : tNav('showSidebarTitle')}
            aria-label={isOpen ? tNav('hideSidebarTitle') : tNav('showSidebarTitle')}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 sm:w-5 sm:h-5 text-brand-ink hover:text-brand-orange transition-colors"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect x="2.5" y="4.5" width="13" height="3.5" rx="1.75" fill="currentColor" />
              <circle cx="19.25" cy="6.25" r="2.25" fill="#F9A8D4" />
              <rect x="2.5" y="10.25" width="13" height="3.5" rx="1.75" fill="currentColor" />
              <rect x="2.5" y="16" width="8" height="3.5" rx="1.75" fill="currentColor" />
            </svg>
          </button>

          {/* Quick Role Switcher trigger button */}
          <button
            type="button"
            onClick={() => setIsSwitcherOpen(true)}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-white border border-slate-900/10 shadow-editorial-sm text-xs font-semibold tracking-wide text-brand-ink hover:text-brand-orange transition-colors truncate max-w-[140px] xs:max-w-[180px] sm:max-w-none shrink text-left"
            title={tNav('switchCareerTooltip')}
          >
            <Target className="w-3.5 h-3.5 text-brand-orange shrink-0" />
            <span className="truncate">{currentRole ? currentRole.title : tNav('selectCareerGoal')}</span>
            <ChevronRight className="w-3 h-3 text-brand-ink/40 shrink-0" />
          </button>
          <span className="hidden md:inline-block text-xs font-semibold text-brand-ink/60 truncate">
            {tNav('stageLabel')} <span className="font-bold text-brand-ink uppercase">{state.stage.replace(/_/g, ' ')}</span>
          </span>
        </div>

      {/* Right Controls - guaranteed to fit smoothly on all screens */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        <LanguageSelector compact />

        {/* Readiness Meter Pill */}
        <Link
          href={ROUTES.app.analytics.home}
          className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-brand-yellow/60 border border-slate-900/10 text-xs font-bold text-brand-ink hover:bg-brand-yellow transition-colors shadow-editorial-sm shrink-0"
        >
          <Award className="w-3.5 h-3.5 text-brand-ink shrink-0" />
          <span><span className="hidden sm:inline">{tNav('readiness')}: </span><strong className="text-brand-orange">{state.assessmentScore !== undefined && state.assessmentScore > 0 ? `${state.readinessScore}%` : tNav('selectGoal')}</strong></span>
        </Link>

        {/* Notifications Icon with live unread count */}
        <Link
          href={ROUTES.app.notifications}
          className="relative p-2 rounded-xl bg-white border border-slate-900/10 text-brand-ink hover:text-brand-orange transition-colors shadow-editorial-sm shrink-0"
          aria-label={tNav('notificationsAria')}
        >
          <Bell className="w-4 h-4" />
          {unreadNotifications > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 bg-brand-rose text-white text-[9px] font-bold rounded-full flex items-center justify-center">
              {unreadNotifications}
            </span>
          )}
        </Link>

        {/* Settings Shortcut - always visible on mobile & desktop */}
        <Link
          href={ROUTES.app.settings}
          className="p-2 rounded-xl bg-white border border-slate-900/10 text-brand-ink hover:text-brand-orange transition-colors shadow-editorial-sm shrink-0"
          aria-label={tNav('settingsAria')}
        >
          <Settings className="w-4 h-4" />
        </Link>
      </div>
    </header>

      {/* Quick Role Switcher Modal */}
      {isSwitcherOpen && (
        <div
          className="fixed inset-0 bg-brand-ink/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setIsSwitcherOpen(false)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-900/10 shadow-editorial-lg max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-[#EEF0FA]/60">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#475569] block">
                  {tNav('activeCareerGoalContext')}
                </span>
                <h3 className="font-display text-lg sm:text-xl font-bold uppercase text-[#1E293B]">
                  {tNav('changeCareerRole')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSwitcherOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-[#1E293B] hover:border-[#4F46E5] transition-colors"
                aria-label={tCommon('close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Roles Picker */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 bg-white">
              <CareerRolePicker
                selectedSlug={draftRoleSlug || state.targetCareerSlug}
                onSelect={(slug) => setDraftRoleSlug(slug)}
                compact
              />
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <Link
                href={ROUTES.app.career.discover}
                onClick={() => setIsSwitcherOpen(false)}
                className="text-xs font-bold uppercase text-[#4F46E5] hover:underline flex items-center gap-1"
              >
                {tNav('browseCareerAtlas')}
              </Link>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDraftRoleSlug('');
                    setIsSwitcherOpen(false);
                  }}
                  className="text-xs rounded-xl"
                >
                  {tCommon('cancel')}
                </Button>
                <Button
                  variant="accent"
                  size="sm"
                  disabled={!draftRoleSlug || draftRoleSlug === state.targetCareerSlug}
                  onClick={() => {
                    if (draftRoleSlug) {
                      handleSelectRole(draftRoleSlug);
                      setDraftRoleSlug('');
                    }
                  }}
                  className="text-xs rounded-xl bg-[#4F46E5] text-white hover:bg-[#4338CA] disabled:opacity-50"
                >
                  {tNav('saveCareerGoal')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assessment Career Switch Confirmation Modal */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 bg-brand-ink/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in"
          onClick={handleCancelChange}
        >
          <div
            className="bg-brand-paper border-[2px] border-brand-ink shadow-editorial max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-brand-orange pb-2 border-b border-brand-ink/20">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
                {tNav('changeCareerConfirmTitle')}
              </h3>
            </div>

            <p className="text-xs sm:text-sm text-brand-ink/80 leading-relaxed">
              {tNav('changeCareerCurrentPrefix')} <strong className="text-brand-ink uppercase">{currentRole?.title}</strong>.
            </p>
            <p className="text-xs sm:text-sm text-brand-ink/80 leading-relaxed">
              {tNav('changeCareerNewPrefix')} <strong className="text-brand-orange uppercase">{targetRoleTitle}</strong>.
            </p>
            <div className="p-3 bg-brand-cream border border-brand-ink/30 text-xs text-brand-ink/70">
              {tNav('changeCareerSavedNote')}
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <Button
                variant="outline"
                size="md"
                onClick={handleCancelChange}
              >
                {tNav('keepCurrent')}
              </Button>
              <Button
                variant="accent"
                size="md"
                onClick={handleConfirmChange}
              >
                {tNav('changeCareerAction')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
