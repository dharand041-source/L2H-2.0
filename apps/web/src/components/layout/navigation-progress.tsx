'use client';

import { usePathname } from '@/i18n/navigation';
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
export function triggerQuickNavShower(hrefOrLabel?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('l2h:nav-start', { detail: { target: hrefOrLabel || '' } })
  );
}

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);
  const [progress, setProgress] = useState(0);
  const safetyTimerRef = useRef<number | null>(null);
  const trickleTimerRef = useRef<number | null>(null);

  const stopShower = useCallback(() => {
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (trickleTimerRef.current) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    setProgress(100);
    window.setTimeout(() => {
      setNavigating(false);
      setProgress(0);
    }, 120);
  }, []);

  const startShower = useCallback(() => {
    setNavigating(true);
    setProgress(28);

    if (trickleTimerRef.current) window.clearInterval(trickleTimerRef.current);
    trickleTimerRef.current = window.setInterval(() => {
      setProgress((prev) => (prev >= 90 ? 90 : Math.min(90, prev + (prev < 60 ? 16 : 6))));
    }, 140);

    if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
    safetyTimerRef.current = window.setTimeout(() => {
      stopShower();
    }, 10000);
  }, [stopShower]);

  useEffect(() => {
    if (navigating) {
      stopShower();
    }
  }, [pathname, searchParams, navigating, stopShower]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      try {
        const destUrl = new URL(anchor.href, window.location.origin);
        if (destUrl.origin !== window.location.origin) return;
        const currentFull = window.location.pathname + window.location.search;
        const destFull = destUrl.pathname + destUrl.search;
        if (destFull === currentFull) return;
        startShower();
      } catch {}
    };

    const handleCustomStart = () => {
      startShower();
    };

    document.addEventListener('click', handleClick, true);
    window.addEventListener('l2h:nav-start', handleCustomStart);
    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('l2h:nav-start', handleCustomStart);
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
      if (trickleTimerRef.current) window.clearInterval(trickleTimerRef.current);
    };
  }, [startShower]);

  if (!navigating && progress === 0) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 h-[2.5px] z-[9999] bg-transparent pointer-events-none"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      aria-label="Page navigation progress"
    >
      <div
        className="h-full bg-gradient-to-r from-[#4F46E5] via-[#F97316] to-[#10B981] transition-all duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function NavigationProgressShower() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}
