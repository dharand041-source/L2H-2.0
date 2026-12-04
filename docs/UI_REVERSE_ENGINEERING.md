# UI Reverse Engineering & Reference Workflow Analysis

## 1. Existing Visual Identity & Layout Patterns

- **Visual System:** Swiss Editorial Grid (`1.5px solid #171714` structural borders, offset solid shadows `2px/3px/5px/8px 0px #171714`, warm cream `#EBE9E1` canvas, `#F7F5EF` paper surfaces, `#E43D12` orange primary, `#D6536D` rose secondary, `#EFB11D` yellow progress, `#FFA2B6` pink soft tags).
- **Navigation Shells:**
  - Public Marketing: `EditorialNav` (`apps/web/src/components/layout/editorial-nav.tsx`) — sticky header, brand block, 4 links, auth-aware CTA.
  - Authenticated Portal: `PortalSidebar` + `PortalTopbar` + `PortalMobileNav` + `MobileBottomNav` (`apps/web/src/components/layout/`).

## 2. Reference Platform UX Patterns Applied to Learn2Hire

| Reference | UX Pattern Adopted (Without Copying Branding/Code) | Learn2Hire Target |
|---|---|---|
| **roadmap.sh** | Interactive dependency stages, clear prerequisite unlocking, completion checkboxes, effort tags | `/app/learning/roadmap` & `/app/career/compare` |
| **freeCodeCamp** | Step-by-step guided curriculum + immediate practice verification + zero paywall links | `/app/learning/*` & `/app/practice/*` |
| **Programiz** | Clean code + output pane, deterministic test-case feedback, inline hints | `/app/practice/coding` & `/app/practice/sql` |
| **HackerRank** | Timer, question navigator, difficulty pills, post-submit rubric & explanations | `/app/assessments/baseline` & `/app/assessments/[id]` |
| **Exercism** | Structured milestone review, non-automatic verification status, mentor/AI feedback separation | `/app/projects/*` & `/app/skill-proof/*` |
| **LinkedIn** | Structured candidate skill passport, career comparison, saved jobs, application status timeline | `/app/profile`, `/app/career/*`, `/app/opportunities/*`, `/app/applications/*` |

## 3. UI Gaps Found in Audit

1. Several `ROUTES` links either hit 404 or fall into `[slug]` / `[id]` catch-all pages.
2. Sidebar lacks direct links for **AI Career Coach** (`/app/coach`), **Leaderboard** (`/app/leaderboard`), and role-gated **Admin** (`/app/admin`).
3. Numeric KPIs (`dashboard`, `analytics`, `skill-analysis`, `leaderboard`, `resume/analyzer`) are static text and can benefit from motion-safe `CountUp` and `AnimatedList` / `SpotlightCard` enhancements mapped strictly to `brand-*` tokens.
4. `apps/web/src/components/ui/menu.tsx` contains an unused `UserProfileSidebarDemo` exporting a `cdn.21st.dev` demo image URL (`lines 199-251`) that should be cleaned up or isolated so no external demo URL leaks into production bundles.
