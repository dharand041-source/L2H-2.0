'use client';

import * as React from 'react';
import { Link } from '@/i18n/navigation';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface NavItem {
  icon: React.ReactNode;
  label: string;
  href: string;
  isSeparator?: boolean;
  isActive?: boolean;
  badgeCount?: number;
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
  defaultOpen?: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  avatarUrl: string;
}

export interface UserProfileSidebarProps {
  user: UserProfile;
  navItems?: NavItem[];
  navGroups?: NavGroup[];
  logoutItem: {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
  };
  className?: string;
  onClose?: () => void;
}

export const sidebarVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.15,
    },
  },
};

export const itemVariants = {
  hidden: { opacity: 1, x: 0 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.15,
    },
  },
};

export const UserProfileSidebar = React.forwardRef<HTMLDivElement, UserProfileSidebarProps>(
  ({ user, navItems = [], navGroups, logoutItem, className, onClose }, ref) => {
    const [collapsedGroups, setCollapsedGroups] = React.useState<Record<string, boolean>>({});

    const toggleGroup = (id: string) => {
      setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const handleLinkClick = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        onClose?.();
      }
    };

    const renderNavItem = (item: NavItem, key: React.Key) => {
      const isInternal = item.href.startsWith('/');
      const activeClasses = item.isActive
        ? 'bg-[#EEF2FF] text-brand-orange border border-brand-orange/25 shadow-editorial-sm font-bold'
        : 'text-brand-ink/80 hover:bg-white/90 hover:text-brand-orange border border-transparent font-semibold';

      const content = (
        <>
          <span
            className={cn(
              'mr-2.5 h-4 w-4 shrink-0 flex items-center justify-center transition-colors',
              item.isActive ? 'text-brand-orange' : 'text-brand-ink/60 group-hover:text-brand-orange'
            )}
          >
            {item.icon}
          </span>
          <span className="truncate">{item.label}</span>
          {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
            <span className="ml-auto mr-1 min-w-[18px] h-[18px] px-1.5 rounded-full bg-brand-rose text-white text-[10px] font-bold flex items-center justify-center shrink-0">
              {item.badgeCount}
            </span>
          )}
          <ChevronRight
            className={cn(
              typeof item.badgeCount === 'number' && item.badgeCount > 0 ? '' : 'ml-auto',
              'h-3.5 w-3.5 shrink-0 transition-opacity',
              item.isActive
                ? 'opacity-100 text-brand-orange'
                : 'opacity-0 text-brand-ink/40 group-hover:opacity-100 group-hover:text-brand-orange'
            )}
          />
        </>
      );

      return (
        <React.Fragment key={key}>
          {item.isSeparator && <motion.div variants={itemVariants} className="h-3" />}
          {isInternal ? (
            <motion.div variants={itemVariants}>
              <Link
                href={item.href}
                onClick={handleLinkClick}
                aria-current={item.isActive ? 'page' : undefined}
                className={cn(
                  'group flex items-center rounded-xl px-3 py-2 text-xs tracking-wide transition-all',
                  activeClasses
                )}
              >
                {content}
              </Link>
            </motion.div>
          ) : (
            <motion.a
              href={item.href}
              variants={itemVariants}
              onClick={handleLinkClick}
              aria-current={item.isActive ? 'page' : undefined}
              className={cn(
                'group flex items-center rounded-xl px-3 py-2 text-xs tracking-wide transition-all',
                activeClasses
              )}
            >
              {content}
            </motion.a>
          )}
        </React.Fragment>
      );
    };

    return (
      <motion.aside
        ref={ref}
        className={cn(
          'flex h-full w-full max-w-xs flex-col rounded-3xl border border-slate-900/10 bg-white/85 backdrop-blur-md p-4 text-brand-ink shadow-editorial select-none',
          className
        )}
        initial="hidden"
        animate="visible"
        variants={sidebarVariants}
        aria-label="Workspace Sidebar Navigation"
      >
        {/* User Info Header */}
        <motion.div variants={itemVariants} className="flex items-center justify-between p-1.5 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={`${user.name}'s avatar`}
                className="h-10 w-10 rounded-full object-cover shrink-0 border border-slate-900/15 shadow-editorial-sm bg-brand-paper"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-brand-orange text-white font-display flex items-center justify-center text-sm shrink-0 shadow-editorial-sm">
                {user.name ? user.name.charAt(0).toUpperCase() : 'C'}
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm text-brand-ink truncate leading-tight tracking-tight">{user.name}</span>
              {user.email && (
                <span className="text-[11px] font-medium text-brand-ink/60 truncate leading-normal">{user.email}</span>
              )}
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-xl text-brand-ink hover:text-brand-orange hover:bg-brand-cream/60 border border-slate-900/10 transition-colors cursor-pointer shrink-0"
              title="Close sidebar"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </motion.div>

        <motion.div variants={itemVariants} className="my-3 border-t border-slate-900/10 shrink-0" />

        {/* Navigation Links */}
        <nav className="flex-1 min-h-0 space-y-3 overflow-y-auto pr-1 overscroll-contain" role="navigation" aria-label="Main Portal Navigation">
          {navGroups && navGroups.length > 0
            ? navGroups.map((group) => {
                const hasActive = group.items.some((it) => it.isActive);
                const isExplicitlyToggled = collapsedGroups[group.id] !== undefined;
                const isOpen = isExplicitlyToggled
                  ? !collapsedGroups[group.id]
                  : group.defaultOpen !== false || hasActive;

                return (
                  <div key={group.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      aria-expanded={isOpen}
                      aria-controls={`nav-group-${group.id}`}
                      className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/55 hover:text-brand-ink transition-colors rounded-lg"
                    >
                      <span>{group.title}</span>
                      <ChevronDown
                        className={cn(
                          'w-3.5 h-3.5 transition-transform duration-150',
                          isOpen ? 'rotate-0' : '-rotate-90'
                        )}
                      />
                    </button>
                    {isOpen && (
                      <div id={`nav-group-${group.id}`} className="space-y-0.5">
                        {group.items.map((item, idx) => renderNavItem(item, `${group.id}-${idx}`))}
                      </div>
                    )}
                  </div>
                );
              })
            : navItems.map((item, index) => renderNavItem(item, index))}
        </nav>

        {/* Logout Button */}
        <motion.div variants={itemVariants} className="mt-3 pt-3 border-t border-slate-900/10 shrink-0">
          <button
            type="button"
            onClick={logoutItem.onClick}
            className="group flex w-full items-center rounded-xl px-3 py-2 text-xs font-semibold tracking-wide text-brand-rose transition-all hover:bg-brand-blush/50 hover:text-brand-ink border border-transparent"
          >
            <span className="mr-2.5 h-4 w-4 shrink-0 flex items-center justify-center text-brand-rose">
              {logoutItem.icon}
            </span>
            <span>{logoutItem.label}</span>
          </button>
        </motion.div>
      </motion.aside>
    );
  }
);

UserProfileSidebar.displayName = 'UserProfileSidebar';

export default UserProfileSidebar;
