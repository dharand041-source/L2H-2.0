'use client';

import { Link, useRouter } from '@/i18n/navigation';
import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { LanguageSelector } from '@/components/layout/language-selector';

import { useCandidateState } from '@/lib/data/state-store';
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  Globe,
  Bell,
  Eye,
  Sliders,
  Sparkles,
  RefreshCw,
  LogOut,
  Download,
  AlertTriangle,
  MapPin
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EditorialTabs } from '@/components/ui/editorial-tabs';
import { ROUTES } from '@/lib/routes';
import {
  SettingsStore,
  PlatformSettings,
  DEFAULT_PLATFORM_SETTINGS
} from '@/lib/settings';

export default function SettingsPage() {
  const router = useRouter();
  const { signOut } = useCandidateState();
  const tAcc = useTranslations('Account');
  const tCommon = useTranslations('Common');
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [activeTab, setActiveTab] = useState<'PRIVACY' | 'CAREER' | 'ASSESSMENT' | 'NOTIFICATIONS' | 'ACCOUNT'>('PRIVACY');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);
  const [confirmClearCache, setConfirmClearCache] = useState(false);

  useEffect(() => {
    setSettings(SettingsStore.getSettings());
  }, []);

  const handleToggle = (key: keyof PlatformSettings) => {
    const updated = SettingsStore.saveSettings({ [key]: !settings[key] });
    setSettings(updated);
    showSavedBadge();
  };

  const handleSelectChange = (key: keyof PlatformSettings, val: any) => {
    const updated = SettingsStore.saveSettings({ [key]: val });
    setSettings(updated);
    showSavedBadge();
  };

  const showSavedBadge = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const tabs = [
    { label: tAcc('setTabPrivacy'), value: 'PRIVACY' as const },
    { label: tAcc('setTabCareer'), value: 'CAREER' as const },
    { label: tAcc('setTabAssessment'), value: 'ASSESSMENT' as const },
    { label: tAcc('setTabNotifications'), value: 'NOTIFICATIONS' as const },
    { label: tAcc('setTabAccount'), value: 'ACCOUNT' as const },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b-[1.5px] border-brand-ink pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="editorial-badge bg-brand-yellow text-brand-ink">
              {tAcc('setBadge')}
            </span>
            <span className="text-xs font-mono text-brand-ink/70 font-bold uppercase tracking-wider">
              {tAcc('setTagline')}
            </span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
            {tAcc('settingsTitle')}
          </h1>
          <p className="text-base text-brand-ink/80 max-w-2xl mt-1">
            {tAcc('settingsSubtitle')}
          </p>
        </div>

        {savedSuccess && (
          <div className="p-2.5 bg-brand-yellow border border-brand-ink text-xs font-bold text-brand-ink flex items-center gap-1.5 shadow-editorial-sm shrink-0">
            <CheckCircle2 className="w-4 h-4 text-brand-ink" /> {tAcc('setSaved')}
          </div>
        )}
      </div>

      {/* Tabs */}
      <EditorialTabs
        tabs={tabs}
        value={activeTab}
        onChange={(val) => setActiveTab(val)}
      />

      {/* Content Panels */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial space-y-6">
        {/* 1. PRIVACY & EMPLOYER DISCLOSURE */}
        {activeTab === 'PRIVACY' && (
          <div className="space-y-6">
            <div className="border-b border-brand-ink/15 pb-3">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                {tAcc('setPrivacyHeading')}
              </h2>
              <p className="text-xs text-brand-ink/70 mt-0.5">
                {tAcc('setPrivacySub')}
              </p>
            </div>

            <div className="space-y-4">
              <label className="flex items-start gap-3 p-3.5 bg-brand-cream border border-brand-ink/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.allowEmployerSkillReceipts}
                  onChange={() => handleToggle('allowEmployerSkillReceipts')}
                  className="mt-0.5 w-4 h-4 accent-brand-orange"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold uppercase text-brand-ink block">
                    {tAcc('setPrivacySkillReceiptsTitle')}
                  </span>
                  <p className="text-[11px] text-brand-ink/75">
                    {tAcc('setPrivacySkillReceiptsDesc')}
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 bg-brand-cream border border-brand-ink/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.allowEmployerProjectScorecards}
                  onChange={() => handleToggle('allowEmployerProjectScorecards')}
                  className="mt-0.5 w-4 h-4 accent-brand-orange"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold uppercase text-brand-ink block">
                    {tAcc('setPrivacyProjectsTitle')}
                  </span>
                  <p className="text-[11px] text-brand-ink/75">
                    {tAcc('setPrivacyProjectsDesc')}
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 bg-brand-cream border border-brand-ink/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.allowEmployerResumeInspection}
                  onChange={() => handleToggle('allowEmployerResumeInspection')}
                  className="mt-0.5 w-4 h-4 accent-brand-orange"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold uppercase text-brand-ink block">
                    {tAcc('setPrivacyResumeTitle')}
                  </span>
                  <p className="text-[11px] text-brand-ink/75">
                    {tAcc('setPrivacyResumeDesc')}
                  </p>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* 2. CAREER & WORK PREFERENCES */}
        {activeTab === 'CAREER' && (
          <div className="space-y-6">
            <div className="border-b border-brand-ink/15 pb-3">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                {tAcc('setCareerHeading')}
              </h2>
              <p className="text-xs text-brand-ink/70 mt-0.5">
                {tAcc('setCareerSub')}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-extrabold uppercase text-brand-ink/70 block mb-1">
                  {tAcc('setWorkModeLabel')}
                </label>
                <select
                  value={settings.workModePreference}
                  onChange={(e) => handleSelectChange('workModePreference', e.target.value)}
                  className="w-full p-2.5 text-xs font-bold bg-brand-cream border border-brand-ink text-brand-ink focus:outline-none"
                >
                  <option value="ANY">{tAcc('setWorkModeAny')}</option>
                  <option value="REMOTE">{tAcc('setWorkModeRemote')}</option>
                  <option value="HYBRID">{tAcc('setWorkModeHybrid')}</option>
                  <option value="ONSITE">{tAcc('setWorkModeOnsite')}</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-extrabold uppercase text-brand-ink/70 block mb-1">
                  {tAcc('setEmpTypeLabel')}
                </label>
                <select
                  value={settings.employmentTypePreference}
                  onChange={(e) => handleSelectChange('employmentTypePreference', e.target.value)}
                  className="w-full p-2.5 text-xs font-bold bg-brand-cream border border-brand-ink text-brand-ink focus:outline-none"
                >
                  <option value="ANY">{tAcc('setEmpTypeAny')}</option>
                  <option value="FULL_TIME">{tAcc('setEmpTypeFull')}</option>
                  <option value="INTERNSHIP">{tAcc('setEmpTypeIntern')}</option>
                  <option value="STARTUP">{tAcc('setEmpTypeStartup')}</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-extrabold uppercase text-brand-ink/70 block mb-1">
                  {tAcc('setMatchThresholdLabel')}
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="50"
                    max="95"
                    step="5"
                    value={settings.matchThresholdPercent}
                    onChange={(e) => handleSelectChange('matchThresholdPercent', parseInt(e.target.value, 10))}
                    className="w-full accent-brand-orange"
                  />
                  <span className="font-display text-xl font-bold text-brand-ink shrink-0">
                    {settings.matchThresholdPercent}%
                  </span>
                </div>
                <p className="text-[11px] text-brand-ink/60 mt-1">
                  {tAcc('setMatchThresholdDesc', { pct: settings.matchThresholdPercent })}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 3. ASSESSMENT & ANTI-REPETITION */}
        {activeTab === 'ASSESSMENT' && (
          <div className="space-y-6">
            <div className="border-b border-brand-ink/15 pb-3">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                {tAcc('setAssessHeading')}
              </h2>
              <p className="text-xs text-brand-ink/70 mt-0.5">
                {tAcc('setAssessSub')}
              </p>
            </div>

            <div className="space-y-4">
              <label className="flex items-start gap-3 p-3.5 bg-brand-cream border border-brand-ink/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.antiRepetitionActive}
                  onChange={() => handleToggle('antiRepetitionActive')}
                  className="mt-0.5 w-4 h-4 accent-brand-orange"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold uppercase text-brand-ink block">
                    {tAcc('setAntiRepTitle')}
                  </span>
                  <p className="text-[11px] text-brand-ink/75">
                    {tAcc('setAntiRepDesc')}
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 bg-brand-cream border border-brand-ink/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.adaptiveDifficultyActive}
                  onChange={() => handleToggle('adaptiveDifficultyActive')}
                  className="mt-0.5 w-4 h-4 accent-brand-orange"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold uppercase text-brand-ink block">
                    {tAcc('setAdaptiveTitle')}
                  </span>
                  <p className="text-[11px] text-brand-ink/75">
                    {tAcc('setAdaptiveDesc')}
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 bg-brand-cream border border-brand-ink/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showAnswerExplanations}
                  onChange={() => handleToggle('showAnswerExplanations')}
                  className="mt-0.5 w-4 h-4 accent-brand-orange"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold uppercase text-brand-ink block">
                    {tAcc('setExplainTitle')}
                  </span>
                  <p className="text-[11px] text-brand-ink/75">
                    {tAcc('setExplainDesc')}
                  </p>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* 4. NOTIFICATION ALERTS */}
        {activeTab === 'NOTIFICATIONS' && (
          <div className="space-y-6">
            <div className="border-b border-brand-ink/15 pb-3">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                {tAcc('setNotifHeading')}
              </h2>
              <p className="text-xs text-brand-ink/70 mt-0.5">
                {tAcc('setNotifSub')}
              </p>
            </div>

            <div className="space-y-4">
              <label className="flex items-center justify-between p-3.5 bg-brand-cream border border-brand-ink/20 cursor-pointer">
                <div>
                  <span className="text-xs font-bold uppercase text-brand-ink block">
                    {tAcc('setNotifJobsTitle')}
                  </span>
                  <span className="text-[11px] text-brand-ink/70">
                    {tAcc('setNotifJobsDesc')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifyJobMatches}
                  onChange={() => handleToggle('notifyJobMatches')}
                  className="w-4 h-4 accent-brand-orange"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 bg-brand-cream border border-brand-ink/20 cursor-pointer">
                <div>
                  <span className="text-xs font-bold uppercase text-brand-ink block">
                    {tAcc('setNotifRoadmapTitle')}
                  </span>
                  <span className="text-[11px] text-brand-ink/70">
                    {tAcc('setNotifRoadmapDesc')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifyRoadmapMilestones}
                  onChange={() => handleToggle('notifyRoadmapMilestones')}
                  className="w-4 h-4 accent-brand-orange"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 bg-brand-cream border border-brand-ink/20 cursor-pointer">
                <div>
                  <span className="text-xs font-bold uppercase text-brand-ink block">
                    {tAcc('setNotifAppsTitle')}
                  </span>
                  <span className="text-[11px] text-brand-ink/70">
                    {tAcc('setNotifAppsDesc')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifyApplicationUpdates}
                  onChange={() => handleToggle('notifyApplicationUpdates')}
                  className="w-4 h-4 accent-brand-orange"
                />
              </label>
            </div>
          </div>
        )}

        {/* 5. ACCOUNT & SECURITY */}
        {activeTab === 'ACCOUNT' && (
          <div className="space-y-6">
            <div className="border-b border-brand-ink/15 pb-3">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                {tAcc('setAccountHeading')}
              </h2>
              <p className="text-xs text-brand-ink/70 mt-0.5">
                {tAcc('setAccountSub')}
              </p>
            </div>

            <div className="p-4 bg-brand-cream border border-brand-ink/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase text-brand-ink">
                  {tAcc('setLanguageHeading')}
                </div>
                <p className="text-[11px] text-brand-ink/70">{tAcc('setLanguageDesc')}</p>
              </div>
              <LanguageSelector />
            </div>

            <div className="p-4 bg-brand-cream border border-brand-ink/30 space-y-3">
              <div className="text-xs font-semibold text-brand-ink">
                {tAcc('setSessionStatus')} <strong className="text-green-700">{tAcc('setSignedInActive')}</strong>
              </div>
              <p className="text-[11px] text-brand-ink/70 leading-relaxed">
                {tAcc('setRlsNote')}
              </p>
            </div>

            {cacheNotice && (
              <div className="p-3 bg-brand-yellow border border-brand-ink text-xs font-bold text-brand-ink flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{cacheNotice}</span>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link href={ROUTES.app.profile}>
                <Button variant="outline" size="sm">
                  {tAcc('setEditProfileBtn')}
                </Button>
              </Link>

              <Link href={ROUTES.onboarding}>
                <Button variant="outline" size="sm">
                  {tAcc('setRevisitOnboardingBtn')}
                </Button>
              </Link>

              <Button
                variant="outline"
                size="sm"
                disabled={isSigningOut}
                onClick={async () => {
                  setIsSigningOut(true);
                  await signOut();
                  router.push(ROUTES.auth.login);
                }}
              >
                <LogOut className="w-3.5 h-3.5 mr-1.5" />
                {isSigningOut ? tAcc('setSigningOut') : tAcc('setSignOut')}
              </Button>

              {!confirmClearCache ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmClearCache(true)}
                  className="text-brand-rose hover:text-brand-orange"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  {tAcc('setClearCacheBtn')}
                </Button>
              ) : (
                <div className="flex items-center gap-2 p-2 bg-red-50 border border-red-300">
                  <span className="text-[11px] font-semibold text-red-900">
                    {tAcc('setConfirmClearPrompt')}
                  </span>
                  <Button
                    variant="accent"
                    size="sm"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        Object.keys(window.localStorage).forEach((key) => {
                          if (key.startsWith('l2h_')) {
                            window.localStorage.removeItem(key);
                          }
                        });
                      }
                      setConfirmClearCache(false);
                      setCacheNotice(tAcc('setCacheClearedNotice'));
                    }}
                  >
                    {tAcc('setConfirmClearBtn')}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmClearCache(false)}>
                    {tCommon('cancel')}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
