'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import {
  LayoutDashboard,
  FileText,
  Terminal,
  Target,
  Menu,
} from 'lucide-react';
import { ROUTES } from '@/lib/routes';
import { useSidebar } from './sidebar-context';

export const PortalMobileNav: React.FC = () => {
  const pathname = usePathname();
  const tNav = useTranslations('Navigation');
  const { open } = useSidebar();

  const bottomNavItems = [
    { label: tNav('mobileDashboard'), href: ROUTES.app.dashboard, icon: LayoutDashboard },
    { label: tNav('mobileResume'), href: ROUTES.app.resume.home, icon: FileText },
    { label: tNav('mobileArena'), href: ROUTES.app.practice.home, icon: Terminal },
    { label: tNav('mobileMatches'), href: ROUTES.app.resume.jobMatch, icon: Target },
  ];

  return (
    <nav
      aria-label="Mobile Quick Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-900/10 px-2 py-1.5 flex items-center justify-around shadow-editorial"
    >
      {bottomNavItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href === ROUTES.app.practice.home && pathname?.startsWith(ROUTES.app.practice.home)) ||
          (item.href === ROUTES.app.resume.jobMatch && pathname?.startsWith(ROUTES.app.resume.jobMatch));

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-col items-center justify-center px-2.5 py-1 rounded-xl transition-all ${
              isActive
                ? 'text-brand-orange bg-[#EEF2FF] font-bold'
                : 'text-brand-ink/75 hover:text-brand-orange font-semibold'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="text-[10px] tracking-wide mt-0.5">{item.label}</span>
          </Link>
        );
      })}

      <button
        type="button"
        onClick={open}
        aria-label={tNav('openMenuAria')}
        className="flex flex-col items-center justify-center px-2.5 py-1 rounded-xl text-brand-ink/75 hover:text-brand-orange font-semibold"
      >
        <Menu className="w-4 h-4" />
        <span className="text-[10px] tracking-wide mt-0.5">{tNav('mobileMenu')}</span>
      </button>
    </nav>
  );
};
