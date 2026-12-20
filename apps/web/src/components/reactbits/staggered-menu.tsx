'use client';

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { gsap } from 'gsap';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { triggerQuickNavShower } from '@/components/layout/navigation-progress';
import './StaggeredMenu.css';

export interface StaggeredMenuItem {
  label: string;
  ariaLabel?: string;
  link: string;
  icon?: React.ReactNode;
  isActive?: boolean;
  badgeCount?: number;
  onClick?: () => void;
}

export interface StaggeredMenuGroup {
  id: string;
  title: string;
  items: StaggeredMenuItem[];
  defaultOpen?: boolean;
}

export interface StaggeredMenuSocialItem {
  label: string;
  link: string;
  external?: boolean;
}

export interface StaggeredMenuProps {
  position?: 'left' | 'right';
  colors?: string[];
  items?: StaggeredMenuItem[];
  groups?: StaggeredMenuGroup[];
  socialItems?: StaggeredMenuSocialItem[];
  displaySocials?: boolean;
  displayItemNumbering?: boolean;
  className?: string;
  logoUrl?: string;
  brandTitle?: string;
  brandSubtitle?: string;
  menuButtonColor?: string;
  openMenuButtonColor?: string;
  accentColor?: string;
  changeMenuColorOnOpen?: boolean;
  isFixed?: boolean;
  closeOnClickAway?: boolean;
  onMenuOpen?: () => void;
  onMenuClose?: () => void;
  headerExtras?: React.ReactNode;
  panelHeader?: React.ReactNode;
  footerAction?: React.ReactNode;
}

export const StaggeredMenu: React.FC<StaggeredMenuProps> = ({
  position = 'right',
  colors = ['#F9A8D4', '#A7F3D0', '#4F46E5'],
  items = [],
  groups,
  socialItems = [],
  displaySocials = true,
  displayItemNumbering = true,
  className,
  logoUrl = '/favicon.svg',
  brandTitle = 'LEARN-2-HIRE',
  brandSubtitle = 'Career Platform',
  menuButtonColor = '#1E293B',
  openMenuButtonColor = '#1E293B',
  accentColor = '#4F46E5',
  changeMenuColorOnOpen = true,
  isFixed = true,
  closeOnClickAway = true,
  onMenuOpen,
  onMenuClose,
  headerExtras,
  panelHeader,
  footerAction,
}) => {
  const router = useRouter();
  const tNav = useTranslations('Navigation');
  const menuLabel = tNav('menu');
  const closeLabel = tNav('close');
  const [open, setOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const openRef = useRef(false);
  const panelRef = useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (panelRef.current) {
      panelRef.current.inert = !open;
    }
  }, [open]);
  const preLayersRef = useRef<HTMLDivElement | null>(null);
  const preLayerElsRef = useRef<HTMLElement[]>([]);
  const plusHRef = useRef<HTMLSpanElement | null>(null);
  const plusVRef = useRef<HTMLSpanElement | null>(null);
  const iconRef = useRef<HTMLSpanElement | null>(null);
  const textInnerRef = useRef<HTMLSpanElement | null>(null);
  const textWrapRef = useRef<HTMLSpanElement | null>(null);
  const [textLines, setTextLines] = useState<string[]>([menuLabel, closeLabel]);

  React.useEffect(() => {
    setTextLines(openRef.current ? [closeLabel, menuLabel] : [menuLabel, closeLabel]);
  }, [menuLabel, closeLabel]);

  const openTlRef = useRef<gsap.core.Timeline | null>(null);
  const closeTweenRef = useRef<gsap.core.Tween | null>(null);
  const spinTweenRef = useRef<gsap.core.Tween | null>(null);
  const textCycleAnimRef = useRef<gsap.core.Tween | null>(null);
  const colorTweenRef = useRef<gsap.core.Tween | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const busyRef = useRef(false);
  const itemEntranceTweenRef = useRef<gsap.core.Tween | null>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const panel = panelRef.current;
      const preContainer = preLayersRef.current;
      const plusH = plusHRef.current;
      const plusV = plusVRef.current;
      const icon = iconRef.current;
      const textInner = textInnerRef.current;
      if (!panel || !plusH || !plusV || !icon || !textInner) return;

      let preLayers: HTMLElement[] = [];
      if (preContainer) {
        preLayers = Array.from(preContainer.querySelectorAll<HTMLElement>('.sm-prelayer'));
      }
      preLayerElsRef.current = preLayers;

      const offscreen = position === 'left' ? -100 : 100;
      gsap.set([panel, ...preLayers], { xPercent: offscreen, opacity: 1 });
      if (preContainer) {
        gsap.set(preContainer, { xPercent: 0, opacity: 1 });
      }
      gsap.set(plusH, { transformOrigin: '50% 50%', rotate: 0 });
      gsap.set(plusV, { transformOrigin: '50% 50%', rotate: 90 });
      gsap.set(icon, { rotate: 0, transformOrigin: '50% 50%' });
      gsap.set(textInner, { yPercent: 0 });
      if (toggleBtnRef.current) gsap.set(toggleBtnRef.current, { color: menuButtonColor });
    });
    return () => ctx.revert();
  }, [menuButtonColor, position]);

  const buildOpenTimeline = useCallback(() => {
    const panel = panelRef.current;
    const layers = preLayerElsRef.current;
    if (!panel) return null;

    openTlRef.current?.kill();
    if (closeTweenRef.current) {
      closeTweenRef.current.kill();
      closeTweenRef.current = null;
    }
    itemEntranceTweenRef.current?.kill();

    const itemEls = Array.from(panel.querySelectorAll<HTMLElement>('.sm-panel-itemLabel'));
    const numberEls = Array.from(panel.querySelectorAll<HTMLElement>('.sm-panel-item'));
    const socialTitle = panel.querySelector<HTMLElement>('.sm-socials-title');
    const socialLinks = Array.from(panel.querySelectorAll<HTMLElement>('.sm-socials-link'));

    const offscreen = position === 'left' ? -100 : 100;
    const layerStates = layers.map((el) => ({ el, start: offscreen }));
    const panelStart = offscreen;

    if (itemEls.length) {
      gsap.set(itemEls, { yPercent: 140, rotate: 10 });
    }
    if (numberEls.length) {
      gsap.set(numberEls, { '--sm-num-opacity': 0 } as gsap.TweenVars);
    }
    if (socialTitle) {
      gsap.set(socialTitle, { opacity: 0 });
    }
    if (socialLinks.length) {
      gsap.set(socialLinks, { y: 25, opacity: 0 });
    }

    const tl = gsap.timeline({ paused: true });

    layerStates.forEach((ls, i) => {
      tl.fromTo(ls.el, { xPercent: ls.start }, { xPercent: 0, duration: 0.5, ease: 'power4.out' }, i * 0.07);
    });
    const lastTime = layerStates.length ? (layerStates.length - 1) * 0.07 : 0;
    const panelInsertTime = lastTime + (layerStates.length ? 0.08 : 0);
    const panelDuration = 0.65;
    tl.fromTo(
      panel,
      { xPercent: panelStart },
      { xPercent: 0, duration: panelDuration, ease: 'power4.out' },
      panelInsertTime
    );

    if (itemEls.length) {
      const itemsStartRatio = 0.15;
      const itemsStart = panelInsertTime + panelDuration * itemsStartRatio;
      tl.to(
        itemEls,
        {
          yPercent: 0,
          rotate: 0,
          duration: 0.85,
          ease: 'power4.out',
          stagger: { each: 0.06, from: 'start' },
        },
        itemsStart
      );
      if (numberEls.length) {
        tl.to(
          numberEls,
          {
            duration: 0.5,
            ease: 'power2.out',
            '--sm-num-opacity': 1,
            stagger: { each: 0.05, from: 'start' },
          } as gsap.TweenVars,
          itemsStart + 0.08
        );
      }
    }

    if (socialTitle || socialLinks.length) {
      const socialsStart = panelInsertTime + panelDuration * 0.4;
      if (socialTitle) {
        tl.to(
          socialTitle,
          {
            opacity: 1,
            duration: 0.45,
            ease: 'power2.out',
          },
          socialsStart
        );
      }
      if (socialLinks.length) {
        tl.to(
          socialLinks,
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            ease: 'power3.out',
            stagger: { each: 0.06, from: 'start' },
            onComplete: () => {
              gsap.set(socialLinks, { clearProps: 'opacity' });
            },
          },
          socialsStart + 0.04
        );
      }
    }

    openTlRef.current = tl;
    return tl;
  }, [position]);

  const playOpen = useCallback(() => {
    if (busyRef.current) return;
    busyRef.current = true;
    const tl = buildOpenTimeline();
    if (tl) {
      tl.eventCallback('onComplete', () => {
        busyRef.current = false;
      });
      tl.play(0);
    } else {
      busyRef.current = false;
    }
  }, [buildOpenTimeline]);

  const playClose = useCallback(() => {
    openTlRef.current?.kill();
    openTlRef.current = null;
    itemEntranceTweenRef.current?.kill();

    const panel = panelRef.current;
    const layers = preLayerElsRef.current;
    if (!panel) return;

    const all = [...layers, panel];
    closeTweenRef.current?.kill();
    const offscreen = position === 'left' ? -100 : 100;
    closeTweenRef.current = gsap.to(all, {
      xPercent: offscreen,
      duration: 0.12,
      ease: 'power3.in',
      overwrite: 'auto',
      onComplete: () => {
        const itemEls = Array.from(panel.querySelectorAll<HTMLElement>('.sm-panel-itemLabel'));
        if (itemEls.length) {
          gsap.set(itemEls, { yPercent: 140, rotate: 10 });
        }
        const numberEls = Array.from(panel.querySelectorAll<HTMLElement>('.sm-panel-item'));
        if (numberEls.length) {
          gsap.set(numberEls, { '--sm-num-opacity': 0 } as gsap.TweenVars);
        }
        const socialTitle = panel.querySelector<HTMLElement>('.sm-socials-title');
        const socialLinks = Array.from(panel.querySelectorAll<HTMLElement>('.sm-socials-link'));
        if (socialTitle) gsap.set(socialTitle, { opacity: 0 });
        if (socialLinks.length) gsap.set(socialLinks, { y: 25, opacity: 0 });
        busyRef.current = false;
      },
    });
  }, [position]);

  const animateIcon = useCallback((opening: boolean) => {
    const icon = iconRef.current;
    if (!icon) return;
    spinTweenRef.current?.kill();
    if (opening) {
      spinTweenRef.current = gsap.to(icon, { rotate: 225, duration: 0.8, ease: 'power4.out', overwrite: 'auto' });
    } else {
      spinTweenRef.current = gsap.to(icon, { rotate: 0, duration: 0.35, ease: 'power3.inOut', overwrite: 'auto' });
    }
  }, []);

  const animateColor = useCallback(
    (opening: boolean) => {
      const btn = toggleBtnRef.current;
      if (!btn) return;
      colorTweenRef.current?.kill();
      if (changeMenuColorOnOpen) {
        const targetColor = opening ? openMenuButtonColor : menuButtonColor;
        colorTweenRef.current = gsap.to(btn, {
          color: targetColor,
          delay: 0.18,
          duration: 0.3,
          ease: 'power2.out',
        });
      } else {
        gsap.set(btn, { color: menuButtonColor });
      }
    },
    [openMenuButtonColor, menuButtonColor, changeMenuColorOnOpen]
  );

  React.useEffect(() => {
    if (toggleBtnRef.current) {
      if (changeMenuColorOnOpen) {
        const targetColor = openRef.current ? openMenuButtonColor : menuButtonColor;
        gsap.set(toggleBtnRef.current, { color: targetColor });
      } else {
        gsap.set(toggleBtnRef.current, { color: menuButtonColor });
      }
    }
  }, [changeMenuColorOnOpen, menuButtonColor, openMenuButtonColor]);

  const animateText = useCallback((opening: boolean) => {
    const inner = textInnerRef.current;
    if (!inner) return;
    textCycleAnimRef.current?.kill();

    const currentLabel = opening ? menuLabel : closeLabel;
    const targetLabel = opening ? closeLabel : menuLabel;
    const cycles = 3;
    const seq = [currentLabel];
    let last = currentLabel;
    for (let i = 0; i < cycles; i++) {
      last = last === menuLabel ? closeLabel : menuLabel;
      seq.push(last);
    }
    if (last !== targetLabel) seq.push(targetLabel);
    seq.push(targetLabel);
    setTextLines(seq);

    gsap.set(inner, { yPercent: 0 });
    const lineCount = seq.length;
    const finalShift = ((lineCount - 1) / lineCount) * 100;
    textCycleAnimRef.current = gsap.to(inner, {
      yPercent: -finalShift,
      duration: 0.5 + lineCount * 0.07,
      ease: 'power4.out',
    });
  }, [menuLabel, closeLabel]);

  const prefetchMenuLinksGently = useCallback(() => {
    const links: string[] = [];
    items.forEach((it) => {
      if (it.link && it.link.startsWith('/')) links.push(it.link);
    });
    groups?.forEach((g) => {
      g.items.forEach((it) => {
        if (it.link && it.link.startsWith('/')) links.push(it.link);
      });
    });
    links.forEach((href, idx) => {
      window.setTimeout(() => {
        try {
          router.prefetch(href);
        } catch {}
      }, idx * 70);
    });
  }, [items, groups, router]);

  const toggleMenu = useCallback(() => {
    const target = !openRef.current;
    openRef.current = target;
    setOpen(target);
    if (target) {
      prefetchMenuLinksGently();
      onMenuOpen?.();
      playOpen();
    } else {
      onMenuClose?.();
      playClose();
    }
    animateIcon(target);
    animateColor(target);
    animateText(target);
  }, [playOpen, playClose, animateIcon, animateColor, animateText, onMenuOpen, onMenuClose, prefetchMenuLinksGently]);

  const closeMenu = useCallback(() => {
    if (openRef.current) {
      openRef.current = false;
      setOpen(false);
      onMenuClose?.();
      playClose();
      animateIcon(false);
      animateColor(false);
      animateText(false);
    }
  }, [playClose, animateIcon, animateColor, animateText, onMenuClose]);

  const handleItemNavigate = useCallback(
    (e: React.MouseEvent, item: StaggeredMenuItem) => {
      if (item.onClick) {
        e.preventDefault();
        triggerQuickNavShower(item.label);
        closeMenu();
        item.onClick();
        return;
      }
      if (item.link) {
        triggerQuickNavShower(item.link);
      }
      closeMenu();
    },
    [closeMenu]
  );

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  React.useEffect(() => {
    if (!closeOnClickAway || !open) return;

    const handleClickOutside = (event: MouseEvent) => {
      const targetNode = event.target as Node | null;
      if (
        panelRef.current &&
        targetNode &&
        !panelRef.current.contains(targetNode) &&
        toggleBtnRef.current &&
        !toggleBtnRef.current.contains(targetNode)
      ) {
        closeMenu();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [closeOnClickAway, open, closeMenu]);

  const wrapperStyle: React.CSSProperties | undefined = accentColor
    ? ({ ['--sm-accent' as string]: accentColor } as React.CSSProperties)
    : undefined;

  return (
    <div
      className={(className ? className + ' ' : '') + 'staggered-menu-wrapper' + (isFixed ? ' fixed-wrapper' : '')}
      style={wrapperStyle}
      data-position={position}
      data-open={open || undefined}
    >
      <div ref={preLayersRef} className="sm-prelayers" aria-hidden="true">
        {(() => {
          const raw = colors && colors.length ? colors.slice(0, 4) : ['#F9A8D4', '#A7F3D0', '#4F46E5'];
          const arr = [...raw];
          if (arr.length >= 3) {
            const mid = Math.floor(arr.length / 2);
            arr.splice(mid, 1);
          }
          return arr.map((c, i) => <div key={i} className="sm-prelayer" style={{ background: c }} />);
        })()}
      </div>

      <header className="staggered-menu-header" aria-label="Main navigation header">
        <Link href="/" className="sm-logo group" aria-label="Learn2Hire Home">
          {logoUrl ? (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-brand-orange flex items-center justify-center font-display text-white text-base sm:text-lg shadow-editorial-sm group-hover:bg-brand-rose transition-colors shrink-0">
                L2H
              </div>
              <div className="flex flex-col justify-center min-w-0">
                <span className="font-display text-base sm:text-xl tracking-tight leading-none text-brand-ink whitespace-nowrap">
                  {brandTitle}
                </span>
                {brandSubtitle && (
                  <span className="text-[10px] font-semibold tracking-wide text-brand-ink/60 mt-0.5 hidden sm:inline-block truncate">
                    {brandSubtitle}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <span className="font-display text-lg font-bold text-brand-ink">{brandTitle}</span>
          )}
        </Link>

        <div className="sm-header-actions">
          {headerExtras}
          <button
            ref={toggleBtnRef}
            className="sm-toggle"
            aria-label={open ? tNav('closeMenuAria') : tNav('openMenuAria')}
            aria-expanded={open}
            aria-controls="staggered-menu-panel"
            onClick={toggleMenu}
            type="button"
          >
            <span ref={textWrapRef} className="sm-toggle-textWrap" aria-hidden="true">
              <span ref={textInnerRef} className="sm-toggle-textInner">
                {textLines.map((l, i) => (
                  <span className="sm-toggle-line" key={i}>
                    {l}
                  </span>
                ))}
              </span>
            </span>
            <span ref={iconRef} className="sm-icon" aria-hidden="true">
              <span ref={plusHRef} className="sm-icon-line" />
              <span ref={plusVRef} className="sm-icon-line sm-icon-line-v" />
            </span>
          </button>
        </div>
      </header>

      <aside id="staggered-menu-panel" ref={panelRef} className="staggered-menu-panel" aria-hidden={!open}>
        <div className="sm-panel-inner">
          {panelHeader && <div className="pb-2">{panelHeader}</div>}
          {groups && groups.length > 0 ? (
            <div className="sm-panel-groups" data-numbering={displayItemNumbering || undefined}>
              {groups.map((grp) => {
                const hasActive = grp.items.some((it) => it.isActive);
                const isExplicitlyToggled = collapsedGroups[grp.id] !== undefined;
                const isGroupOpen = isExplicitlyToggled
                  ? !collapsedGroups[grp.id]
                  : grp.defaultOpen !== false || hasActive;

                return (
                  <div key={grp.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleGroup(grp.id)}
                      aria-expanded={isGroupOpen}
                      className="sm-group-header"
                    >
                      <span>{grp.title}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          isGroupOpen ? 'rotate-0' : '-rotate-90'
                        }`}
                      />
                    </button>
                    {isGroupOpen && (
                      <ul className="sm-panel-list" role="list">
                        {grp.items.map((it, idx) => (
                          <li className="sm-panel-itemWrap" key={it.label + idx}>
                            {it.onClick ? (
                              <button
                                type="button"
                                className="sm-panel-item text-left text-brand-rose"
                                aria-label={it.ariaLabel || it.label}
                                onClick={(e) => handleItemNavigate(e, it)}
                              >
                                {it.icon && <span className="w-4 h-4 shrink-0 flex items-center justify-center">{it.icon}</span>}
                                <span className="sm-panel-itemLabel truncate">{it.label}</span>
                              </button>
                            ) : (
                              <Link
                                className="sm-panel-item"
                                href={it.link}
                                prefetch={false}
                                aria-label={it.ariaLabel || it.label}
                                aria-current={it.isActive ? 'page' : undefined}
                                data-active={it.isActive ? 'true' : undefined}
                                onMouseEnter={() => {
                                  try {
                                    router.prefetch(it.link);
                                  } catch {}
                                }}
                                onPointerDown={() => {
                                  try {
                                    router.prefetch(it.link);
                                  } catch {}
                                }}
                                onFocus={() => {
                                  try {
                                    router.prefetch(it.link);
                                  } catch {}
                                }}
                                onClick={(e) => handleItemNavigate(e, it)}
                              >
                                {it.icon && (
                                  <span
                                    className={`w-4 h-4 shrink-0 flex items-center justify-center ${
                                      it.isActive ? 'text-brand-orange' : 'text-brand-ink/65'
                                    }`}
                                  >
                                    {it.icon}
                                  </span>
                                )}
                                <span className="sm-panel-itemLabel truncate">{it.label}</span>
                                {typeof it.badgeCount === 'number' && it.badgeCount > 0 && (
                                  <span className="ml-auto mr-5 min-w-[18px] h-[18px] px-1.5 rounded-full bg-brand-rose text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                    {it.badgeCount}
                                  </span>
                                )}
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <ul className="sm-panel-list" role="list" data-numbering={displayItemNumbering || undefined}>
              {items && items.length ? (
                items.map((it, idx) => (
                  <li className="sm-panel-itemWrap" key={it.label + idx}>
                    <Link
                      className="sm-panel-item"
                      href={it.link}
                      prefetch={false}
                      aria-label={it.ariaLabel || it.label}
                      data-index={idx + 1}
                      onMouseEnter={() => {
                        try {
                          router.prefetch(it.link);
                        } catch {}
                      }}
                      onFocus={() => {
                        try {
                          router.prefetch(it.link);
                        } catch {}
                      }}
                      onClick={(e) => handleItemNavigate(e, it)}
                    >
                      <span className="sm-panel-itemLabel">{it.label}</span>
                    </Link>
                  </li>
                ))
              ) : (
                <li className="sm-panel-itemWrap" aria-hidden="true">
                  <span className="sm-panel-item">
                    <span className="sm-panel-itemLabel">No items</span>
                  </span>
                </li>
              )}
            </ul>
          )}

          {footerAction && <div className="pt-2">{footerAction}</div>}

          {displaySocials && socialItems && socialItems.length > 0 && (
            <div className="sm-socials" aria-label={tNav('quickLinks')}>
              <h3 className="sm-socials-title">{tNav('quickLinks')}</h3>
              <ul className="sm-socials-list" role="list">
                {socialItems.map((s, i) => (
                  <li key={s.label + i} className="sm-socials-item">
                    {s.external ? (
                      <a href={s.link} target="_blank" rel="noopener noreferrer" className="sm-socials-link">
                        {s.label}
                      </a>
                    ) : (
                      <Link href={s.link} className="sm-socials-link" onClick={() => closeMenu()}>
                        {s.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

export default StaggeredMenu;
