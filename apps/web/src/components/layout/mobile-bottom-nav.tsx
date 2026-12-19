'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { Home, BookOpen, Terminal, Briefcase, User } from 'lucide-react';
import { ROUTES } from '@/lib/routes';

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname();
  const tNav = useTranslations('Navigation');

  const navItems = [
    { label: tNav('mobileHome'), href: ROUTES.app.dashboard, icon: Home },
    { label: tNav('mobileLearn'), href: ROUTES.app.learning.home, icon: BookOpen },
    { label: tNav('mobilePractice'), href: ROUTES.app.practice.home, icon: Terminal },
    { label: tNav('mobileJobs'), href: ROUTES.app.opportunities.jobs, icon: Briefcase },
    { label: tNav('mobileProfile'), href: ROUTES.app.profile, icon: User },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-brand-cream/95 backdrop-blur-md border-t border-slate-900/10 px-2 py-2">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname?.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-150 ${
                isActive
                  ? 'bg-brand-orange text-white shadow-editorial-sm'
                  : 'text-brand-ink hover:text-brand-orange'
              }`}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
