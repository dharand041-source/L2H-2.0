# Component Migration Plan (React Bits & 21st.dev)

All imported or adapted components MUST preserve Learn2Hire's exact Swiss Editorial tokens (`#E43D12`, `#D6536D`, `#FFA2B6`, `#EFB11D`, `#EBE9E1`, `#171714`, `#F7F5EF`), `1.5px` ink borders, offset editorial shadows, and `prefers-reduced-motion` accessibility.

## 1. React Bits Components (`apps/web/src/components/reactbits/`)

| Component | Target Pages | Implementation Notes |
|---|---|---|
| `SplitText` | Landing Hero (`/`), Page Headers | Lightweight TypeScript + `framer-motion` staggered word/line reveal respecting `useReducedMotion()` |
| `BlurText` | Landing subheadlines, Coach/Atlas headers | Smooth blur-to-sharp entrance with reduced-motion fallback |
| `CountUp` | Dashboard, Analytics, Skill Analysis, Resume Analyzer, Leaderboard | Smooth numeric interpolation using `requestAnimationFrame` + `IntersectionObserver`, reduced-motion instant value |
| `SpotlightCard` | Landing loop console, Practice Arena, AI Coach cards | Editorial-bordered card with subtle warm `#E43D12` / `#EFB11D` radial highlight on pointer hover |
| `TiltedCard` | Career Atlas, Project Builder, Job Discovery cards | Subtle 3D perspective tilt (`<= 4deg`) preserving sharp `border-brand-ink` & `shadow-editorial` |
| `AnimatedList` | Learning Roadmap tasks, Leaderboard rows, Notifications, Interview history | Staggered `framer-motion` list transitions without blocking clicks or scrolling |
| `ScrollReveal` | Landing sections, Assessment intro | IntersectionObserver reveal with zero layout shift |

## 2. 21st.dev Pattern Components (`apps/web/src/components/ui/`)

| Component | Target Pages | Design Adaptation |
|---|---|---|
| `EditorialTabs` | Analytics, Career Atlas, Practice, Admin | Sharp `border-brand-ink` segmented tabs matching existing `settings/page.tsx` tab bar |
| `AIChatShell` | AI Career Coach (`/app/coach`) | Structured message bubbles (`brand-paper` assistant / `brand-ink` user), prompt chips, streaming/loading indicator, provider badge |
| `DataTable` | Leaderboard (`/app/leaderboard`), Admin (`/app/admin`) | Accessible responsive table with `border-brand-ink` dividers and `brand-cream` alternating rows |
| `TimelineStepper` | Roadmap stages, Application detail | Vertical/horizontal editorial step indicator |

## 3. Cleanup Rules

- Remove unused `UserProfileSidebarDemo` (which references an external `cdn.21st.dev` image URL) from `apps/web/src/components/ui/menu.tsx`.
- Never allow rounded SaaS gradients, dark-only glassmorphism, or `#000000`/`#ffffff` theme overrides to replace `brand-*` tokens.
