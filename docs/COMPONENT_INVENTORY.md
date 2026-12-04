# Component Inventory — Learn2Hire 2.0

## 1. Existing UI Primitives (`apps/web/src/components/ui/`)

| Component | File | Purpose | Theme Compliance |
|---|---|---|---|
| `Button` | `ui/button.tsx` | 5 variants (`primary`, `secondary`, `accent`, `outline`, `ghost`), 3 sizes | Uses `brand-orange`, `brand-rose`, `brand-yellow`, `brand-paper`, `brand-ink`, `shadow-editorial` |
| `Card` | `ui/card.tsx` | Editorial card with `hoverable` and `accentBorder` (`orange`, `rose`, `yellow`, `pink`, `none`) | Uses `bg-brand-paper`, `border-brand-ink` |
| `Badge` | `ui/badge.tsx` | Variant tags + L0–L5 difficulty badges | Uses `brand-*` tokens |
| `Metric` | `ui/metric.tsx` | Editorial display KPI with optional trend indicator | Uses `font-display`, `brand-ink`, `brand-orange`, `brand-rose` |
| `ProgressRing` | `ui/progress-ring.tsx` | SVG circular readiness meter | Uses `#EBE9E1`, `#E43D12`, `#EFB11D`, `#D6536D`, `#171714` |
| `UserProfileSidebar` | `ui/menu.tsx` | 21st.dev-derived animated sidebar (`framer-motion`) | Adapted to `brand-cream`, `brand-paper`, `brand-orange`, `brand-ink` |

## 2. Layout & Domain Components

- `components/layout/editorial-nav.tsx`: Public header navigation
- `components/layout/portal-sidebar.tsx`: Authenticated sidebar navigation
- `components/layout/portal-topbar.tsx`: Header bar with role switcher modal, readiness pill, notifications, Judge Demo trigger
- `components/layout/portal-mobile-nav.tsx` & `mobile-bottom-nav.tsx`: Mobile navigation
- `components/layout/sidebar-context.tsx`: Sidebar open/collapse context (`Ctrl+B`)
- `components/auth/google-oauth-button.tsx`: Guarded Google OAuth CTA with Supabase config verification
- `components/interview/interview-voice-input.tsx`: Web Speech API voice capture for mock interviews
- `components/judge/judge-demo-overlay.tsx`: `Ctrl+Shift+J` hackathon subsystem navigator
